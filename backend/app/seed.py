import os
from datetime import datetime, timedelta, timezone
from app.auth_utils import hash_password
from app.extensions import db
from app.models import (
    Complaint,
    ComplaintCategory,
    ComplaintComment,
    ComplaintStatusHistory,
    Department,
    Notification,
    OfficialProfile,
    Permission,
    Role,
    User,
    VolunteerProfile,
)


def seed_database():
    """Populate initial roles, categories, departments, and clearly marked DEMO DATA."""
    roles_spec = [
        ("CITIZEN", "Rural citizen submitting and tracking complaints"),
        ("VOLUNTEER", "Gram Panchayat volunteer reviewing and forwarding complaints"),
        ("DEPARTMENT_OFFICIAL", "Responsible department official resolving assigned complaints"),
        ("PANCHAYAT_ADMIN", "Gram Panchayat administrator managing complaints, volunteers, and departments"),
        ("SUPER_ADMIN", "Institutional platform administrator"),
    ]
    roles = {}
    for name, desc in roles_spec:
        role = Role.query.filter_by(name=name).first()
        if not role:
            role = Role(name=name, description=desc)
            db.session.add(role)
            db.session.flush()
        roles[name] = role

    perms_spec = [
        ("complaint:create", "Submit new complaints"),
        ("complaint:read_own", "View own complaints"),
        ("complaint:review", "Review and forward complaints"),
        ("complaint:resolve", "Resolve or reject assigned complaints"),
        ("admin:manage", "Manage users, volunteers, and departments"),
    ]
    for code, desc in perms_spec:
        if not Permission.query.filter_by(code=code).first():
            db.session.add(Permission(code=code, description=desc))

    departments_spec = [
        ("WATER", "Rural Water Supply & Sanitation", "ಗ್ರಾಮೀಣ ನೀರು ಸರಬರಾಜು ಮತ್ತು ನೈರ್ಮಲ್ಯ", "Drinking water pipelines, borewells, and overhead tanks"),
        ("POWER", "Village Streetlight & Electrical", "ಗ್ರಾಮದ ಬೀದಿ ದೀಪ ಮತ್ತು ವಿದ್ಯುತ್", "Streetlight maintenance, poles, and feeder lines"),
        ("SANITATION", "Cleanliness & Waste Management", "ಸ್ವಚ್ಛತೆ ಮತ್ತು ತ್ಯಾಜ್ಯ ನಿರ್ವಹಣೆ", "Solid waste collection, public hygiene, and Swachhata"),
        ("DRAINAGE", "Stormwater & Drainage Works", "ಚರಂಡಿ ಮತ್ತು ಮಳೆನೀರು ನಿರ್ವಹಣೆ", "Open/closed drains, desilting, and waterlogging"),
        ("ROADS", "Panchayat Roads & Public Works", "ಪಂಚಾಯತ್ ರಸ್ತೆಗಳು ಮತ್ತು ಸಾರ್ವಜನಿಕ ಕಾಮಗಾರಿ", "Village roads, culverts, footpaths, and public buildings"),
        ("GENERAL", "General Civic Administration", "ಸಾಮಾನ್ಯ ನಾಗರಿಕ ಆಡಳಿತ", "Other Gram Panchayat public-service matters"),
    ]
    depts = {}
    for code, en, kn, desc in departments_spec:
        dept = Department.query.filter_by(code=code).first()
        if not dept:
            dept = Department(code=code, name_en=en, name_kn=kn, description=desc, contact_email=f"{code.lower()}@gramseva.demo.local")
            db.session.add(dept)
            db.session.flush()
        depts[code] = dept

    categories_spec = [
        ("drinking-water", "Drinking Water Supply", "ಕುಡಿಯುವ ನೀರಿನ ಸರಬರಾಜು", "Tap water disruption, pipeline leakage, borewell repair", "ಕೊಳಾಯಿ ನೀರಿನ ವ್ಯತ್ಯಯ, ಪೈಪ್‌ಲೈನ್ ಸೋರಿಕೆ, ಬೋರ್‌ವೆಲ್ ದುರಸ್ತಿ", "droplets", "WATER"),
        ("streetlights", "Streetlights", "ಬೀದಿ ದೀಪಗಳು", "Non-working streetlights, damaged poles, dark intersections", "ಕೆಟ್ಟುಹೋದ ಬೀದಿ ದೀಪಗಳು, ಹಾನಿಗೊಳಗಾದ ಕಂಬಗಳು", "lightbulb", "POWER"),
        ("sanitation", "Sanitation & Waste Management", "ನೈರ್ಮಲ್ಯ ಮತ್ತು ತ್ಯಾಜ್ಯ ನಿರ್ವಹಣೆ", "Garbage accumulation, irregular waste collection, public cleanliness", "ಕಸ ಸಂಗ್ರಹಣೆ ವಿಳಂಬ, ಸಾರ್ವಜನಿಕ ಸ್ವಚ್ಛತೆ", "recycle", "SANITATION"),
        ("drainage", "Drainage", "ಚರಂಡಿ ವ್ಯವಸ್ಥೆ", "Blocked drains, overflow, stagnant water", "ಕಟ್ಟಿದ ಚರಂಡಿಗಳು, ನೀರು ನಿಲ್ಲುವಿಕೆ", "waves", "DRAINAGE"),
        ("roads", "Roads & Infrastructure", "ರಸ್ತೆಗಳು ಮತ್ತು ಮೂಲಸೌಕರ್ಯ", "Potholes, damaged village roads, culvert repairs", "ರಸ್ತೆ ಗುಂಡಿಗಳು, ಹದಗೆಟ್ಟ ಗ್ರಾಮೀಣ ರಸ್ತೆಗಳು", "road", "ROADS"),
        ("other", "Other Public Services", "ಇತರೆ ಸಾರ್ವಜನಿಕ ಸೇವೆಗಳು", "Other Gram Panchayat civic infrastructure or service requests", "ಇತರೆ ಗ್ರಾಮ ಪಂಚಾಯತ್ ಸಾರ್ವಜನಿಕ ಸೇವೆಗಳು", "building", "GENERAL"),
    ]
    cats = {}
    for slug, en, kn, desc_en, desc_kn, icon, dept_code in categories_spec:
        cat = ComplaintCategory.query.filter_by(slug=slug).first()
        if not cat:
            cat = ComplaintCategory(
                slug=slug,
                name_en=en,
                name_kn=kn,
                description_en=desc_en,
                description_kn=desc_kn,
                icon=icon,
                default_department_id=depts[dept_code].id,
            )
            db.session.add(cat)
            db.session.flush()
        cats[slug] = cat

    # Demo accounts (clearly marked as demo accounts; password configurable via DEMO_PASSWORD env or default for academic demo)
    demo_pw = os.environ.get("DEMO_ACCOUNT_PASSWORD", "GramSeva@2026")
    demo_users = [
        ("Ramesh Gowda (DEMO)", "citizen@gramseva.demo", "9845000001", "CITIZEN", "Neerumarga", "Ward 2"),
        ("Kavitha Shetty (DEMO)", "volunteer@gramseva.demo", "9845000002", "VOLUNTEER", "Neerumarga", "Ward 2"),
        ("Suresh Nayak (DEMO)", "official.water@gramseva.demo", "9845000003", "DEPARTMENT_OFFICIAL", "Neerumarga", "All"),
        ("Anitha Rao (DEMO)", "admin@gramseva.demo", "9845000004", "PANCHAYAT_ADMIN", "Neerumarga", "All"),
        ("System Coordinator (DEMO)", "superadmin@gramseva.demo", "9845000005", "SUPER_ADMIN", "Mangalore", "All"),
    ]
    created_users = {}
    for full_name, email, phone, role_name, village, ward in demo_users:
        user = User.query.filter_by(email=email).first()
        if not user:
            user = User(
                full_name=full_name,
                email=email,
                phone=phone,
                password_hash=hash_password(demo_pw),
                role_id=roles[role_name].id,
                village=village,
                ward=ward,
                consent_accepted=True,
                consent_timestamp=datetime.now(timezone.utc),
            )
            db.session.add(user)
            db.session.flush()
            if role_name == "VOLUNTEER":
                db.session.add(
                    VolunteerProfile(
                        user_id=user.id,
                        assigned_ward="Ward 2",
                        approval_status="APPROVED",
                        responsibilities="Ward 2 & 3 field verification and citizen onboarding",
                    )
                )
            elif role_name == "DEPARTMENT_OFFICIAL":
                db.session.add(
                    OfficialProfile(
                        user_id=user.id,
                        department_id=depts["WATER"].id,
                        designation="Junior Water Supply Engineer",
                    )
                )
                depts["WATER"].head_official_id = user.id
        created_users[role_name] = user

    # Seed realistic DEMO complaints if none exist
    if Complaint.query.count() == 0:
        now = datetime.now(timezone.utc)
        demo_complaints = [
            {
                "reference_id": "GS-2026-DEMO01",
                "title": "[DEMO] Main pipeline leakage near Neerumarga School",
                "description": "Continuous clean water leakage from the 3-inch distribution pipe near the Government Primary School gate causing low pressure in Ward 2.",
                "category": cats["drinking-water"],
                "dept": depts["WATER"],
                "status": "IN_PROGRESS",
                "priority": "HIGH",
                "village": "Neerumarga",
                "address": "Near Govt Primary School, Ward 2, Neerumarga",
                "volunteer": created_users["VOLUNTEER"],
                "official": created_users["DEPARTMENT_OFFICIAL"],
                "days_ago": 5,
            },
            {
                "reference_id": "GS-2026-DEMO02",
                "title": "[DEMO] Three streetlights non-functional at Cross Road",
                "description": "LED streetlights on poles #14, #15, and #16 have been off for 4 nights, creating safety issues for commuters after dusk.",
                "category": cats["streetlights"],
                "dept": depts["POWER"],
                "status": "ASSIGNED",
                "priority": "MEDIUM",
                "village": "Neerumarga",
                "address": "Bantwal Cross Junction, Ward 1",
                "volunteer": created_users["VOLUNTEER"],
                "official": None,
                "days_ago": 3,
            },
            {
                "reference_id": "GS-2026-DEMO03",
                "title": "[DEMO] Blocked stormwater drain near Market Lane",
                "description": "Silt and plastic debris have clogged the roadside drain, causing water accumulation during evening showers.",
                "category": cats["drainage"],
                "dept": depts["DRAINAGE"],
                "status": "SUBMITTED",
                "priority": "HIGH",
                "village": "Adyar",
                "address": "Market Lane, Ward 4, Adyar",
                "volunteer": None,
                "official": None,
                "days_ago": 1,
            },
            {
                "reference_id": "GS-2026-DEMO04",
                "title": "[DEMO] Borewell handpump repair completed at Kukkikatte",
                "description": "Handpump cylinder washer worn out; residents unable to draw water during power cuts.",
                "category": cats["drinking-water"],
                "dept": depts["WATER"],
                "status": "RESOLVED",
                "priority": "MEDIUM",
                "village": "Kukkikatte",
                "address": "Kukkikatte Colony, Ward 3",
                "volunteer": created_users["VOLUNTEER"],
                "official": created_users["DEPARTMENT_OFFICIAL"],
                "days_ago": 9,
                "resolution_remarks": "Replaced cylinder assembly and tested water flow. Confirmed operational with Ward 3 residents.",
            },
        ]

        for item in demo_complaints:
            created_at = now - timedelta(days=item["days_ago"])
            c = Complaint(
                reference_id=item["reference_id"],
                title=item["title"],
                description=item["description"],
                category_id=item["category"].id,
                citizen_id=created_users["CITIZEN"].id,
                department_id=item["dept"].id,
                assigned_volunteer_id=item["volunteer"].id if item["volunteer"] else None,
                assigned_official_id=item["official"].id if item["official"] else None,
                village=item["village"],
                address=item["address"],
                priority=item["priority"],
                status=item["status"],
                resolution_remarks=item.get("resolution_remarks"),
                is_demo=True,
                created_at=created_at,
                updated_at=created_at,
                resolved_at=(now - timedelta(days=1)) if item["status"] == "RESOLVED" else None,
            )
            db.session.add(c)
            db.session.flush()

            db.session.add(
                ComplaintStatusHistory(
                    complaint_id=c.id,
                    from_status=None,
                    to_status="SUBMITTED",
                    changed_by_id=created_users["CITIZEN"].id,
                    remarks="DEMO complaint submitted.",
                    created_at=created_at,
                )
            )
            if item["status"] != "SUBMITTED":
                db.session.add(
                    ComplaintStatusHistory(
                        complaint_id=c.id,
                        from_status="SUBMITTED",
                        to_status=item["status"],
                        changed_by_id=created_users["VOLUNTEER"].id,
                        remarks=item.get("resolution_remarks") or f"DEMO status updated to {item['status']}.",
                        created_at=created_at + timedelta(hours=6),
                    )
                )
            db.session.add(
                ComplaintComment(
                    complaint_id=c.id,
                    author_id=created_users["VOLUNTEER"].id,
                    body="DEMO NOTE: Field location verified during morning ward visit.",
                    is_internal=False,
                    created_at=created_at + timedelta(hours=4),
                )
            )

        db.session.add(
            Notification(
                user_id=created_users["CITIZEN"].id,
                title="Welcome to GramSeva (DEMO)",
                message="Your demo citizen account is active. You can submit and track Panchayat complaints here.",
                type="INFO",
            )
        )

    db.session.commit()
