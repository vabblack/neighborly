from django.conf import settings
from django.db import models


class MemberProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="member_profile")
    neighborhood = models.CharField(max_length=100)
    is_approved = models.BooleanField(default=False)
    joined_at = models.DateTimeField(auto_now_add=True)
    approved_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} — {'approved' if self.is_approved else 'pending'}"


class ServiceCategory(models.TextChoices):
    HOME = "home", "Home & repairs"
    GARDEN = "garden", "Garden & outdoors"
    ERRANDS = "errands", "Errands & rides"
    DIGITAL = "digital", "Digital & devices"
    CARE = "care", "Care & connection"


class ServiceOffering(models.Model):
    provider = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="service_offerings")
    title = models.CharField(max_length=120)
    category = models.CharField(max_length=20, choices=ServiceCategory.choices)
    description = models.TextField(max_length=1000)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class ServiceRequest(models.Model):
    class Status(models.TextChoices):
        OPEN = "open", "Open"
        CLOSED = "closed", "Closed"

    requester = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="service_requests")
    title = models.CharField(max_length=120)
    category = models.CharField(max_length=20, choices=ServiceCategory.choices)
    description = models.TextField(max_length=1000)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.OPEN)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title
