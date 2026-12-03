from django.contrib import admin
from django.utils import timezone

from .models import MemberProfile, ServiceOffering, ServiceRequest


@admin.register(MemberProfile)
class MemberProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "neighborhood", "is_approved", "joined_at", "approved_at")
    list_filter = ("is_approved", "joined_at")
    search_fields = ("user__username", "user__first_name", "user__email", "neighborhood")
    actions = ("approve_selected",)

    @admin.action(description="Approve selected members")
    def approve_selected(self, request, queryset):
        count = queryset.filter(is_approved=False, user__is_staff=False).update(is_approved=True, approved_at=timezone.now())
        self.message_user(request, f"Approved {count} member(s).")


@admin.register(ServiceOffering)
class ServiceOfferingAdmin(admin.ModelAdmin):
    list_display = ("title", "provider", "category", "is_active", "created_at")
    list_filter = ("category", "is_active")
    search_fields = ("title", "description", "provider__username")


@admin.register(ServiceRequest)
class ServiceRequestAdmin(admin.ModelAdmin):
    list_display = ("title", "requester", "category", "status", "created_at")
    list_filter = ("category", "status")
    search_fields = ("title", "description", "requester__username")
