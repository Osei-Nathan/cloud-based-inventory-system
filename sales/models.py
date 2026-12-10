from django.db import models
from django.core.exceptions import ValidationError
from django.utils import timezone

from accounts.models import CustomUser
from products.models import Product


class Sale(models.Model):
    """Represents a completed sale transaction."""
    customer_name = models.CharField(max_length=255)
    created_by = models.ForeignKey(
        CustomUser,
        on_delete=models.PROTECT,
        related_name='sales_created',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Sale #{self.pk} - {self.customer_name}"

    def recalculate_total(self):
        self.total_amount = sum(item.line_total for item in self.items.all())
        self.save(update_fields=['total_amount'])

    def delete(self, *args, **kwargs):
        for item in list(self.items.select_related('product')):
            item.product.stock_quantity += item.quantity
            item.product.save(update_fields=['stock_quantity'])
        return super().delete(*args, **kwargs)


class SaleItem(models.Model):
    """Represents an individual item in a sale."""
    sale = models.ForeignKey(Sale, related_name='items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name='sale_items')
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']

    @property
    def line_total(self):
        return self.quantity * self.unit_price

    def clean(self):
        super().clean()
        if self.quantity <= 0:
            raise ValidationError({'quantity': 'Quantity must be greater than zero.'})

        available = self.product.stock_quantity
        if self.pk:
            previous = SaleItem.objects.select_related('product').get(pk=self.pk)
            if previous.product_id == self.product_id:
                available += previous.quantity

        if available < self.quantity:
            raise ValidationError(
                {'quantity': f'Not enough stock for {self.product.name}. Available: {available}'}
            )

    def save(self, *args, **kwargs):
        self.full_clean()

        previous = None
        if self.pk:
            previous = SaleItem.objects.select_related('product').get(pk=self.pk)

        super().save(*args, **kwargs)

        if previous is None:
            self.product.stock_quantity -= self.quantity
        elif previous.product_id != self.product_id:
            previous.product.stock_quantity += previous.quantity
            previous.product.save(update_fields=['stock_quantity'])
            self.product.stock_quantity -= self.quantity
        else:
            stock_change = self.quantity - previous.quantity
            self.product.stock_quantity -= stock_change

        self.product.save(update_fields=['stock_quantity'])
        self.sale.recalculate_total()

    def delete(self, *args, **kwargs):
        sale_id = self.sale_id
        self.product.stock_quantity += self.quantity
        self.product.save(update_fields=['stock_quantity'])
        result = super().delete(*args, **kwargs)

        if Sale.objects.filter(pk=sale_id).exists():
            Sale.objects.get(pk=sale_id).recalculate_total()

        return result

    def __str__(self):
        return f"{self.product.name} x {self.quantity}"
