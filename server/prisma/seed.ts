import {
  Gender,
  MaritalStatus,
  ModerationStatus,
  PhotoVisibility,
  PrismaClient,
  ProfileCreatedBy,
  SubscriptionStatus,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import { hashPassword } from '../src/utils/crypto';
import { calculateProfileCompletion } from '../src/utils/privacy';

const prisma = new PrismaClient();

async function seedMembershipPlans() {
  const plans = [
    {
      slug: 'free',
      name: 'Free Membership',
      tagline: 'Begin your search and explore compatible profiles',
      priceNpr: 0,
      priceUsd: 0,
      durationDays: 3650,
      dailyInterestLimit: 5,
      canDirectMessage: false,
      canViewContacts: false,
      priorityListing: false,
      sortOrder: 1,
      features: [
        'Create and customize your detailed profile',
        'Browse verified and member profiles',
        'Send up to 5 interests per day',
        'Shortlist favorite profiles',
      ],
    },
    {
      slug: 'premium',
      name: 'Premium Membership',
      tagline: 'Connect directly with mutual matches and unlock contacts',
      priceNpr: 2499,
      priceUsd: 25,
      durationDays: 90,
      dailyInterestLimit: 50,
      canDirectMessage: true,
      canViewContacts: true,
      priorityListing: false,
      sortOrder: 2,
      features: [
        'Unlimited interest requests',
        'One-to-one private messaging with matches',
        'View protected contact details (with owner consent)',
        'Advanced compatibility filters',
      ],
    },
    {
      slug: 'elite',
      name: 'Elite Membership',
      tagline: 'Priority visibility and dedicated trust verification',
      priceNpr: 5999,
      priceUsd: 59,
      durationDays: 180,
      dailyInterestLimit: 200,
      canDirectMessage: true,
      canViewContacts: true,
      priorityListing: true,
      sortOrder: 3,
      features: [
        'All Premium Membership benefits',
        'Priority placement in search results',
        'Fast-track profile verification review',
        'Dedicated relationship concierge support',
      ],
    },
  ];

  for (const plan of plans) {
    await prisma.membershipPlan.upsert({
      where: { slug: plan.slug },
      update: plan,
      create: plan,
    });
  }
}

async function seedDemoUsers() {
  const freePlan = await prisma.membershipPlan.findUnique({
    where: { slug: 'free' },
  });
  const premiumPlan = await prisma.membershipPlan.findUnique({
    where: { slug: 'premium' },
  });

  const adminPass = await hashPassword('Admin@SoulMate2026');
  const demoPass = await hashPassword('Demo@SoulMate2026');

  await prisma.user.upsert({
    where: { email: 'admin@soulmate.example' },
    update: {},
    create: {
      email: 'admin@soulmate.example',
      passwordHash: adminPass,
      role: UserRole.admin,
      emailVerified: true,
      phoneVerified: true,
    },
  });

  const demoProfiles = [
    {
      email: 'aarav.demo@soulmate.example',
      profileCode: 'SM-100101',
      fullName: 'Aarav Sharma',
      gender: Gender.male,
      dob: new Date('1996-04-14'),
      maritalStatus: MaritalStatus.never_married,
      religion: 'Hindu',
      community: 'Brahmin',
      heightCm: 178,
      motherTongue: 'Nepali',
      country: 'Nepal',
      state: 'Bagmati',
      city: 'Kathmandu',
      aboutMe:
        'Architect and classical music enthusiast who values warmth, honesty, and lifelong learning.',
      highestEducation: 'Master of Architecture',
      collegeUniversity: 'Tribhuvan University',
      occupation: 'Senior Architect',
      annualIncome: 'NPR 18L - 25L',
      annualIncomeMin: 1800000,
      fatherOccupation: 'Retired Civil Engineer',
      motherOccupation: 'School Principal',
      familyType: 'Nuclear',
      familyValues: 'Moderate',
      siblingsCount: 1,
      diet: 'Vegetarian',
      smoking: 'No',
      drinking: 'No',
      hobbies: ['Architecture', 'Hiking', 'Photography'],
      photoUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
      planId: premiumPlan?.id,
    },
    {
      email: 'ananya.demo@soulmate.example',
      profileCode: 'SM-100102',
      fullName: 'Ananya Adhikari',
      gender: Gender.female,
      dob: new Date('1998-08-22'),
      maritalStatus: MaritalStatus.never_married,
      religion: 'Hindu',
      community: 'Chhetri',
      heightCm: 164,
      motherTongue: 'Nepali',
      country: 'Nepal',
      state: 'Gandaki',
      city: 'Pokhara',
      aboutMe:
        'Pediatric resident with a love for quiet mornings, family traditions, and meaningful travel.',
      highestEducation: 'MD Pediatrics',
      collegeUniversity: 'Kathmandu University',
      occupation: 'Medical Doctor',
      annualIncome: 'NPR 15L - 20L',
      annualIncomeMin: 1500000,
      fatherOccupation: 'Business Owner',
      motherOccupation: 'Homemaker',
      familyType: 'Joint',
      familyValues: 'Traditional',
      siblingsCount: 2,
      diet: 'Vegetarian',
      smoking: 'No',
      drinking: 'No',
      hobbies: ['Reading', 'Classical Dance', 'Volunteering'],
      photoUrl:
        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
      planId: freePlan?.id,
    },
    {
      email: 'rohan.demo@soulmate.example',
      profileCode: 'SM-100103',
      fullName: 'Rohan Malhotra',
      gender: Gender.male,
      dob: new Date('1994-11-05'),
      maritalStatus: MaritalStatus.never_married,
      religion: 'Hindu',
      community: 'Khatri',
      heightCm: 181,
      motherTongue: 'Hindi',
      country: 'India',
      state: 'Maharashtra',
      city: 'Mumbai',
      aboutMe:
        'Product lead in fintech, avid runner, and home chef looking for a compassionate partner.',
      highestEducation: 'MBA',
      collegeUniversity: 'IIM Bangalore',
      occupation: 'Product Manager',
      annualIncome: 'INR 35L - 45L',
      annualIncomeMin: 3500000,
      fatherOccupation: 'Chartered Accountant',
      motherOccupation: 'Professor',
      familyType: 'Nuclear',
      familyValues: 'Liberal',
      siblingsCount: 1,
      diet: 'Eggetarian',
      smoking: 'No',
      drinking: 'Socially',
      hobbies: ['Running', 'Cooking', 'Jazz'],
      photoUrl:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
      planId: premiumPlan?.id,
    },
    {
      email: 'meera.demo@soulmate.example',
      profileCode: 'SM-100104',
      fullName: 'Meera Joshi',
      gender: Gender.female,
      dob: new Date('1997-02-19'),
      maritalStatus: MaritalStatus.never_married,
      religion: 'Buddhist',
      community: 'Newar',
      heightCm: 162,
      motherTongue: 'Newari',
      country: 'Nepal',
      state: 'Bagmati',
      city: 'Lalitpur',
      aboutMe:
        'UX researcher passionate about craft, community spaces, and mindful living.',
      highestEducation: 'MSc Human-Computer Interaction',
      collegeUniversity: 'University of Melbourne',
      occupation: 'Senior UX Researcher',
      annualIncome: 'NPR 20L - 30L',
      annualIncomeMin: 2000000,
      fatherOccupation: 'Bank Executive',
      motherOccupation: 'Textile Entrepreneur',
      familyType: 'Nuclear',
      familyValues: 'Moderate',
      siblingsCount: 1,
      diet: 'Non-Vegetarian',
      smoking: 'No',
      drinking: 'Socially',
      hobbies: ['Pottery', 'Sketching', 'Cycling'],
      photoUrl:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
      planId: freePlan?.id,
    },
  ];

  for (const item of demoProfiles) {
    const completionPct = calculateProfileCompletion(item, 1);
    const existing = await prisma.user.findUnique({
      where: { email: item.email },
    });
    if (existing) continue;

    await prisma.user.create({
      data: {
        email: item.email,
        passwordHash: demoPass,
        role: UserRole.member,
        emailVerified: true,
        profile: {
          create: {
            profileCode: item.profileCode,
            // Demo content is strictly flagged and never marked verified without document review
            isDemo: true,
            isFeatured: item.isFeatured,
            verificationStatus: VerificationStatus.unverified,
            createdBy: ProfileCreatedBy.self,
            fullName: item.fullName,
            gender: item.gender,
            dob: item.dob,
            maritalStatus: item.maritalStatus,
            religion: item.religion,
            community: item.community,
            heightCm: item.heightCm,
            motherTongue: item.motherTongue,
            country: item.country,
            state: item.state,
            city: item.city,
            aboutMe: item.aboutMe,
            highestEducation: item.highestEducation,
            collegeUniversity: item.collegeUniversity,
            occupation: item.occupation,
            annualIncome: item.annualIncome,
            annualIncomeMin: item.annualIncomeMin,
            fatherOccupation: item.fatherOccupation,
            motherOccupation: item.motherOccupation,
            familyType: item.familyType,
            familyValues: item.familyValues,
            siblingsCount: item.siblingsCount,
            diet: item.diet,
            smoking: item.smoking,
            drinking: item.drinking,
            hobbies: item.hobbies,
            completionPct,
            photos: {
              create: {
                url: item.photoUrl,
                isPrimary: true,
                visibility: PhotoVisibility.everyone,
                moderationStatus: ModerationStatus.approved,
                sortOrder: 0,
              },
            },
            partnerPreference: {
              create: {
                ageMin: 24,
                ageMax: 33,
                preferredLocations: [item.city, item.country],
              },
            },
          },
        },
        privacySetting: {
          create: {},
        },
        ...(item.planId
          ? {
              subscriptions: {
                create: {
                  planId: item.planId,
                  status: SubscriptionStatus.active,
                },
              },
            }
          : {}),
      },
    });
  }
}

async function seedTestimonialsAndCms() {
  const existingTestimonials = await prisma.testimonial.count();
  if (existingTestimonials === 0) {
    await prisma.testimonial.createMany({
      data: [
        {
          coupleNames: 'Siddharth & Kavya',
          location: 'Kathmandu, Nepal',
          story:
            'We connected through shared family values and a love for mountain trails. Within three months our families met, and we knew we had found home.',
          photoUrl:
            'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
          marriedDate: 'November 2025',
          isDemo: true,
          consentObtained: true,
          isPublished: true,
        },
        {
          coupleNames: 'Vikram & Nisha',
          location: 'Bengaluru, India',
          story:
            'SoulMate made conversations feel respectful and unhurried. The privacy controls gave us complete comfort from day one.',
          photoUrl:
            'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=900&q=80',
          marriedDate: 'February 2026',
          isDemo: true,
          consentObtained: true,
          isPublished: true,
        },
      ],
    });
  }

  const pages = [
    {
      slug: 'about-us',
      title: 'About SoulMate',
      content:
        'SoulMate is a modern matrimonial platform built around trust, verified identity, and meaningful compatibility.',
    },
    {
      slug: 'privacy-policy',
      title: 'Privacy Policy',
      content:
        'Your personal contact details and restricted photographs are never exposed publicly without your explicit consent.',
    },
    {
      slug: 'terms-and-conditions',
      title: 'Terms & Conditions',
      content:
        'All members must be at least 18 years old and provide accurate, respectful profile information.',
    },
    {
      slug: 'faqs',
      title: 'Frequently Asked Questions',
      content:
        'Learn how profile verification, photo privacy controls, and membership plans keep your journey safe.',
    },
  ];

  for (const page of pages) {
    await prisma.cmsPage.upsert({
      where: { slug: page.slug },
      update: page,
      create: page,
    });
  }
}

async function main() {
  await seedMembershipPlans();
  await seedDemoUsers();
  await seedTestimonialsAndCms();
  console.log('SoulMate database seeded successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
