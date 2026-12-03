from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone

from home.models import MemberProfile, ServiceCategory, ServiceOffering, ServiceRequest


class Command(BaseCommand):
    help = "Create local demo admin, approved member, pending member, and sample board entries."

    def handle(self, *args, **options):
        admin_user, created = User.objects.get_or_create(
            username="demo_admin",
            defaults={
                "first_name": "Admin",
                "email": "admin@neighborly.local",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        admin_user.is_staff = True
        admin_user.is_superuser = True
        admin_user.set_password("DemoAdmin123!")
        admin_user.save()

        member_user, _ = User.objects.get_or_create(
            username="maya_oak",
            defaults={
                "first_name": "Maya",
                "email": "maya@neighborly.local",
            },
        )
        member_user.set_password("DemoMember123!")
        member_user.save()
        MemberProfile.objects.update_or_create(
            user=member_user,
            defaults={
                "neighborhood": "Oak Street",
                "is_approved": True,
                "approved_at": timezone.now(),
            },
        )

        neighbor_user, _ = User.objects.get_or_create(
            username="devon_elm",
            defaults={
                "first_name": "Devon",
                "email": "devon@neighborly.local",
            },
        )
        neighbor_user.set_password("DemoMember123!")
        neighbor_user.save()
        MemberProfile.objects.update_or_create(
            user=neighbor_user,
            defaults={
                "neighborhood": "Elm Court",
                "is_approved": True,
                "approved_at": timezone.now(),
            },
        )

        pending_user, _ = User.objects.get_or_create(
            username="sam_pine",
            defaults={
                "first_name": "Sam",
                "email": "sam@neighborly.local",
            },
        )
        pending_user.set_password("DemoMember123!")
        pending_user.save()
        MemberProfile.objects.update_or_create(
            user=pending_user,
            defaults={
                "neighborhood": "Pine Avenue",
                "is_approved": False,
                "approved_at": None,
            },
        )

        if not ServiceOffering.objects.exists():
            ServiceOffering.objects.create(
                provider=member_user,
                title="Cordless drill & shelf-mounting help",
                category=ServiceCategory.HOME,
                description="Happy to bring my stud finder, level, and masonry bits on Saturday mornings around Oak Street.",
            )
            ServiceOffering.objects.create(
                provider=neighbor_user,
                title="Weekend plant watering & compost check",
                category=ServiceCategory.GARDEN,
                description="Available Friday through Sunday to water porch pots and raised beds within walking distance.",
            )
            ServiceOffering.objects.create(
                provider=neighbor_user,
                title="Home Wi-Fi mesh & printer troubleshooting",
                category=ServiceCategory.DIGITAL,
                description="Calm 30-minute evening setups for routers, scanners, and photo backups.",
            )

        if not ServiceRequest.objects.exists():
            ServiceRequest.objects.create(
                requester=member_user,
                title="Help carrying a flat-pack bookcase upstairs",
                category=ServiceCategory.HOME,
                description="Need one extra pair of hands for 15 minutes this Sunday afternoon.",
            )
            ServiceRequest.objects.create(
                requester=neighbor_user,
                title="Pharmacy pickup near Main Street",
                category=ServiceCategory.ERRANDS,
                description="Resting a sprained ankle—grateful if anyone is passing Main Pharmacy tomorrow.",
            )

        self.stdout.write(self.style.SUCCESS("Demo accounts ready: demo_admin / DemoAdmin123! and maya_oak / DemoMember123!"))
