from django.db import models

# Create your models here.
class Customer(models.Model):
    id=models.AutoField(primary_key=True)
    name=models.CharField(max_length=100)
    email=models.EmailField(unique=True)
    phone=models.CharField(max_length=15)
    address=models.TextField()
    city=models.CharField(max_length=100)
    age=models.IntegerField()

    def __str__(self):
        return self.name