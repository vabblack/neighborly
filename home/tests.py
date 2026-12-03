from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from django.contrib.auth.models import User

from .models import MemberProfile, ServiceOffering, ServiceRequest


class LandingPageTests(TestCase):
    def test_landing_page_renders_main_sections(self):
        response = self.client.get(reverse("home:index"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Good things")
        self.assertContains(response, "next door.")
        self.assertContains(response, "cooperative place for household and community services")
        self.assertContains(response, 'id="services"')
        self.assertContains(response, 'id="how-it-works"')
        self.assertContains(response, 'data-fluid-type')
        self.assertContains(response, 'Urban Company')
        self.assertNotContains(response, 'data-mode="prism"')
        self.assertContains(response, 'id="quick-finder-dialog"')
        self.assertContains(response, 'data-board-filter="offer"')

    def test_vercel_host_header_is_allowed(self):
        response = self.client.get(reverse("home:index"), HTTP_HOST="neighborly-one-chi.vercel.app")
        self.assertEqual(response.status_code, 200)


class MemberFlowTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser("admin", "admin@example.com", "AdminPass123!")

    def register(self, username="sam"):
        return self.client.post(reverse("home:signup"), {
            "first_name": "Sam",
            "username": username,
            "email": f"{username}@example.com",
            "neighborhood": "Oak Street",
            "password1": "GoodPass123!",
            "password2": "GoodPass123!",
        })

    def test_signup_creates_pending_member_and_blocks_member_pages(self):
        response = self.register()
        self.assertRedirects(response, reverse("home:pending"))
        member = User.objects.get(username="sam")
        self.assertFalse(member.member_profile.is_approved)
        self.assertRedirects(self.client.get(reverse("home:dashboard")), reverse("home:pending"))
        self.assertRedirects(self.client.get(reverse("home:services")), reverse("home:pending"))
        self.assertRedirects(self.client.get(reverse("home:requests")), reverse("home:pending"))
        self.assertEqual(self.client.post(reverse("home:request_create"), {"title": "Help", "category": "home", "description": "Please help"}).status_code, 302)
        self.assertEqual(ServiceRequest.objects.count(), 0)

    def test_public_and_protected_pages_render_for_the_right_role(self):
        self.assertEqual(self.client.get(reverse("home:signup")).status_code, 200)
        self.assertEqual(self.client.get(reverse("home:login")).status_code, 200)
        self.assertRedirects(self.client.get(reverse("home:dashboard")), reverse("home:login"))
        self.register()
        self.assertEqual(self.client.get(reverse("home:pending")).status_code, 200)
        member = User.objects.get(username="sam")
        MemberProfile.objects.filter(user=member).update(is_approved=True)
        self.assertEqual(self.client.get(reverse("home:offer_create")).status_code, 200)
        self.assertEqual(self.client.get(reverse("home:request_create")).status_code, 200)
        self.assertEqual(self.client.get(reverse("home:requests")).status_code, 200)
        self.client.force_login(self.admin)
        self.assertEqual(self.client.get(reverse("home:admin_dashboard")).status_code, 200)

    def test_staff_approval_unlocks_member_pages(self):
        self.register()
        profile = MemberProfile.objects.get(user__username="sam")
        self.client.force_login(self.admin)
        self.assertContains(self.client.get(reverse("home:admin_dashboard")), "Sam")
        response = self.client.post(reverse("home:approve_member", args=[profile.pk]))
        self.assertRedirects(response, reverse("home:admin_dashboard"))
        profile.refresh_from_db()
        self.assertTrue(profile.is_approved)
        self.assertIsNotNone(profile.approved_at)
        self.client.force_login(profile.user)
        self.assertEqual(self.client.get(reverse("home:dashboard")).status_code, 200)
        self.assertEqual(self.client.get(reverse("home:services")).status_code, 200)

    def test_nonstaff_cannot_approve_and_get_endpoint_cannot_change_state(self):
        self.register()
        profile = MemberProfile.objects.get(user__username="sam")
        self.assertEqual(self.client.post(reverse("home:approve_member", args=[profile.pk])).status_code, 403)
        self.client.force_login(self.admin)
        self.assertEqual(self.client.get(reverse("home:approve_member", args=[profile.pk])).status_code, 405)
        profile.refresh_from_db()
        self.assertFalse(profile.is_approved)

    def test_approved_member_can_offer_request_and_close_own_request(self):
        self.register()
        member = User.objects.get(username="sam")
        MemberProfile.objects.filter(user=member).update(is_approved=True)
        offer_response = self.client.post(reverse("home:offer_create"), {"title": "Plant watering", "category": "garden", "description": "I can water plants."})
        self.assertRedirects(offer_response, reverse("home:services"))
        self.assertEqual(ServiceOffering.objects.get().provider, member)
        self.assertContains(self.client.get(reverse("home:services")), "Plant watering")
        request_response = self.client.post(reverse("home:request_create"), {"title": "Fix a shelf", "category": "home", "description": "The bracket is loose."})
        self.assertRedirects(request_response, reverse("home:requests"))
        item = ServiceRequest.objects.get()
        self.assertEqual(item.requester, member)
        self.assertContains(self.client.get(reverse("home:requests")), "Fix a shelf")
        self.assertRedirects(self.client.post(reverse("home:request_close", args=[item.pk])), reverse("home:requests"))
        item.refresh_from_db()
        self.assertEqual(item.status, ServiceRequest.Status.CLOSED)

    def test_member_cannot_close_another_members_request(self):
        self.register()
        other = User.objects.create_user("alex", password="GoodPass123!")
        MemberProfile.objects.create(user=other, neighborhood="Oak Street", is_approved=True)
        MemberProfile.objects.filter(user__username="sam").update(is_approved=True)
        item = ServiceRequest.objects.create(requester=other, title="Carry a box", category="home", description="One box")
        self.assertEqual(self.client.post(reverse("home:request_close", args=[item.pk])).status_code, 404)
        item.refresh_from_db()
        self.assertEqual(item.status, ServiceRequest.Status.OPEN)

    def test_seed_demo_accounts_can_log_in_as_admin_and_member(self):
        call_command("seed_demo")
        self.assertContains(self.client.get(reverse("home:login")), "demo_admin")
        admin_res = self.client.post(reverse("home:login"), {"username": "demo_admin", "password": "DemoAdmin123!"})
        self.assertRedirects(admin_res, reverse("home:admin_dashboard"))
        self.client.post(reverse("home:logout"))
        member_res = self.client.post(reverse("home:login"), {"username": "maya_oak", "password": "DemoMember123!"})
        self.assertRedirects(member_res, reverse("home:dashboard"))
