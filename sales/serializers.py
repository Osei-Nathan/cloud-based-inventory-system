from django.db import transaction
from rest_framework import serializers

from products.models import Product
from .models import Sale, SaleItem


class SaleItemSerializer(serializers.ModelSerializer):
    line_total = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = SaleItem
        fields = ['id', 'product', 'product_name', 'quantity', 'unit_price', 'line_total', 'created_at']
        read_only_fields = ['id', 'created_at', 'line_total']

    def validate(self, attrs):
        product = attrs.get('product')
        quantity = attrs.get('quantity')
        if product and quantity is not None:
            if quantity <= 0:
                raise serializers.ValidationError({'quantity': 'Quantity must be greater than zero.'})
            if product.stock_quantity < quantity:
                raise serializers.ValidationError({
                    'quantity': f'Not enough stock for {product.name}. Available: {product.stock_quantity}'
                })
        return attrs


class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)

    class Meta:
        model = Sale
        fields = ['id', 'customer_name', 'created_by', 'total_amount', 'created_at', 'updated_at', 'items']
        read_only_fields = ['id', 'created_by', 'total_amount', 'created_at', 'updated_at']

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        if not items_data:
            raise serializers.ValidationError({'items': 'At least one sale item is required.'})

        with transaction.atomic():
            aggregated = {}
            for item_data in items_data:
                product = item_data['product']
                quantity = item_data['quantity']
                if quantity <= 0:
                    raise serializers.ValidationError({'items': 'Quantity must be greater than zero.'})

                entry = aggregated.setdefault(product.id, {'quantity': 0, 'unit_price': item_data['unit_price']})
                entry['quantity'] += quantity

            product_ids = list(aggregated.keys())
            locked_products = Product.objects.select_for_update().in_bulk(product_ids)

            for product_id, entry in aggregated.items():
                product = locked_products.get(product_id)
                if product is None:
                    raise serializers.ValidationError({'items': 'One or more products no longer exist.'})
                if product.stock_quantity < entry['quantity']:
                    raise serializers.ValidationError({
                        'items': f'Not enough stock for {product.name}. Available: {product.stock_quantity}'
                    })

            sale = Sale.objects.create(**validated_data)
            for product_id, entry in aggregated.items():
                SaleItem.objects.create(
                    sale=sale,
                    product=locked_products[product_id],
                    quantity=entry['quantity'],
                    unit_price=entry['unit_price'],
                )

            sale.recalculate_total()
            return sale

    @transaction.atomic
    def update(self, instance, validated_data):
        items_data = validated_data.pop('items', None)

        with transaction.atomic():
            sale = Sale.objects.select_for_update().get(pk=instance.pk)
            sale.customer_name = validated_data.get('customer_name', sale.customer_name)
            sale.save(update_fields=['customer_name', 'updated_at'])

            if items_data is not None:
                for old_item in list(sale.items.select_related('product')):
                    old_item.delete()

                if not items_data:
                    raise serializers.ValidationError({'items': 'At least one sale item is required.'})

                aggregated = {}
                for item_data in items_data:
                    product = item_data['product']
                    quantity = item_data['quantity']
                    if quantity <= 0:
                        raise serializers.ValidationError({'items': 'Quantity must be greater than zero.'})
                    entry = aggregated.setdefault(product.id, {'quantity': 0, 'unit_price': item_data['unit_price']})
                    entry['quantity'] += quantity

                locked_products = Product.objects.select_for_update().in_bulk(list(aggregated.keys()))
                for product_id, entry in aggregated.items():
                    product = locked_products.get(product_id)
                    if product is None:
                        raise serializers.ValidationError({'items': 'One or more products no longer exist.'})
                    if product.stock_quantity < entry['quantity']:
                        raise serializers.ValidationError({
                            'items': f'Not enough stock for {product.name}. Available: {product.stock_quantity}'
                        })

                for product_id, entry in aggregated.items():
                    SaleItem.objects.create(
                        sale=sale,
                        product=locked_products[product_id],
                        quantity=entry['quantity'],
                        unit_price=entry['unit_price'],
                    )

            sale.recalculate_total()
            return sale
