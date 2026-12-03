from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User

from .models import MemberProfile, ServiceOffering, ServiceRequest


class SignUpForm(UserCreationForm):
    first_name = forms.CharField(
        max_length=150,
        label="Your name",
        widget=forms.TextInput(attrs={"autocomplete": "given-name", "placeholder": "e.g. Maya"}),
    )
    email = forms.EmailField(
        required=True,
        widget=forms.EmailInput(attrs={"autocomplete": "email", "placeholder": "e.g. maya@example.com"}),
    )
    neighborhood = forms.CharField(
        max_length=100,
        help_text="A general area is enough; never enter your street number.",
        widget=forms.TextInput(attrs={"autocomplete": "address-level3", "placeholder": "e.g. Oak Street"}),
    )

    class Meta(UserCreationForm.Meta):
        model = User
        fields = ("first_name", "username", "email", "neighborhood", "password1", "password2")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["username"].widget.attrs.update({"autocomplete": "username", "placeholder": "e.g. maya_oak"})
        self.fields["password1"].widget.attrs.update({"autocomplete": "new-password", "placeholder": "Create a password"})
        self.fields["password2"].widget.attrs.update({"autocomplete": "new-password", "placeholder": "Repeat password"})

    def clean_email(self):
        email = self.cleaned_data["email"].strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError("An account already uses this email address.")
        return email

    def save(self, commit=True):
        user = super().save(commit=False)
        user.first_name = self.cleaned_data["first_name"].strip()
        user.email = self.cleaned_data["email"]
        if commit:
            user.save()
            MemberProfile.objects.create(user=user, neighborhood=self.cleaned_data["neighborhood"].strip())
        return user


class ServiceOfferingForm(forms.ModelForm):
    class Meta:
        model = ServiceOffering
        fields = ("title", "category", "description")
        widgets = {
            "title": forms.TextInput(attrs={"placeholder": "e.g. Weekend plant watering or shelf mounting"}),
            "description": forms.Textarea(attrs={"rows": 5, "placeholder": "Describe what you can help with, tools you have, and general availability..."}),
        }


class ServiceRequestForm(forms.ModelForm):
    class Meta:
        model = ServiceRequest
        fields = ("title", "category", "description")
        widgets = {
            "title": forms.TextInput(attrs={"placeholder": "e.g. Need help assembling a bookcase"}),
            "description": forms.Textarea(attrs={"rows": 5, "placeholder": "Describe the task and timing. Keep personal phone numbers or exact house numbers out..."}),
        }
