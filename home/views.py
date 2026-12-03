from django.contrib import messages
from django.contrib.auth import login as auth_login, logout as auth_logout
from django.contrib.auth.forms import AuthenticationForm
from django.db.models import Q
from django.http import HttpResponseNotAllowed
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone

from .access import member_required, staff_required
from .forms import ServiceOfferingForm, ServiceRequestForm, SignUpForm
from .models import MemberProfile, ServiceCategory, ServiceOffering, ServiceRequest


def index(request):
    return render(request, "home/index.html")


def account_destination(user):
    if user.is_staff:
        return "home:admin_dashboard"
    profile = getattr(user, "member_profile", None)
    if profile and profile.is_approved:
        return "home:dashboard"
    return "home:pending"


def signup(request):
    if request.user.is_authenticated:
        return redirect(account_destination(request.user))
    form = SignUpForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        user = form.save()
        auth_login(request, user)
        return redirect("home:pending")
    return render(request, "home/signup.html", {"form": form})


def login_view(request):
    if request.user.is_authenticated:
        return redirect(account_destination(request.user))
    form = AuthenticationForm(request, data=request.POST or None)
    form.fields["username"].widget.attrs.update({"autocomplete": "username", "placeholder": "e.g. maya_oak or demo_admin"})
    form.fields["password"].widget.attrs.update({"autocomplete": "current-password", "placeholder": "Enter your password"})
    if request.method == "POST" and form.is_valid():
        auth_login(request, form.get_user())
        return redirect(account_destination(form.get_user()))
    return render(request, "home/login.html", {"form": form})


def logout_view(request):
    if request.method != "POST":
        return HttpResponseNotAllowed(["POST"])
    auth_logout(request)
    return redirect("home:index")


def pending(request):
    if not request.user.is_authenticated:
        return redirect("home:login")
    destination = account_destination(request.user)
    if destination != "home:pending":
        return redirect(destination)
    return render(request, "home/pending.html")


@member_required
def dashboard(request):
    return render(request, "home/dashboard.html", {
        "offerings": ServiceOffering.objects.filter(provider=request.user)[:3],
        "requests": ServiceRequest.objects.filter(requester=request.user)[:3],
        "open_count": ServiceRequest.objects.filter(requester=request.user, status=ServiceRequest.Status.OPEN).count(),
    })


@member_required
def services(request):
    category = request.GET.get("category", "")
    offerings = ServiceOffering.objects.filter(is_active=True, provider__member_profile__is_approved=True).select_related("provider", "provider__member_profile")
    if category in ServiceCategory.values:
        offerings = offerings.filter(category=category)
    else:
        category = ""
    return render(request, "home/services.html", {"offerings": offerings, "selected_category": category, "categories": ServiceCategory.choices})


@member_required
def offer_create(request):
    form = ServiceOfferingForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        offering = form.save(commit=False)
        offering.provider = request.user
        offering.save()
        messages.success(request, "Your offer is now listed.")
        return redirect("home:services")
    return render(request, "home/service_form.html", {"form": form, "page_title": "Offer a hand", "intro": "Tell neighbors what you can help with.", "submit_label": "Publish offer"})


@member_required
def requests(request):
    items = ServiceRequest.objects.filter(Q(status=ServiceRequest.Status.OPEN, requester__member_profile__is_approved=True) | Q(requester=request.user)).select_related("requester", "requester__member_profile").distinct()
    return render(request, "home/requests.html", {"requests": items})


@member_required
def request_create(request):
    form = ServiceRequestForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        item = form.save(commit=False)
        item.requester = request.user
        item.save()
        messages.success(request, "Your request is now on the board.")
        return redirect("home:requests")
    return render(request, "home/service_form.html", {"form": form, "page_title": "Ask for a hand", "intro": "Describe the help you need. Keep personal contact details out of the public description.", "submit_label": "Post request"})


@member_required
def request_close(request, pk):
    if request.method != "POST":
        return HttpResponseNotAllowed(["POST"])
    item = get_object_or_404(ServiceRequest, pk=pk, requester=request.user)
    item.status = ServiceRequest.Status.CLOSED
    item.save(update_fields=["status"])
    messages.success(request, "Request marked closed.")
    return redirect("home:requests")


@staff_required
def admin_dashboard(request):
    return render(request, "home/admin_dashboard.html", {
        "pending_members": MemberProfile.objects.filter(is_approved=False, user__is_staff=False).select_related("user").order_by("joined_at"),
        "approved_count": MemberProfile.objects.filter(is_approved=True).count(),
        "request_count": ServiceRequest.objects.filter(status=ServiceRequest.Status.OPEN).count(),
    })


@staff_required
def approve_member(request, pk):
    if request.method != "POST":
        return HttpResponseNotAllowed(["POST"])
    profile = get_object_or_404(MemberProfile, pk=pk, is_approved=False, user__is_staff=False)
    profile.is_approved = True
    profile.approved_at = timezone.now()
    profile.save(update_fields=["is_approved", "approved_at"])
    messages.success(request, f"{profile.user.first_name or profile.user.username} is approved.")
    return redirect("home:admin_dashboard")
