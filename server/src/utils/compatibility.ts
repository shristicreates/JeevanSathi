import { PartnerPreference, Profile } from '@prisma/client';
import { calculateAge } from './privacy';

/** Compute a 0-100 compatibility score between viewer preferences and a candidate profile. */
export function computeCompatibilityScore(
  viewerPref: PartnerPreference | null | undefined,
  candidate: Profile
): number {
  if (!viewerPref) return 80;

  let totalWeight = 0;
  let earnedWeight = 0;

  // Age preference (weight 25)
  const age = calculateAge(candidate.dob);
  if (viewerPref.ageMin != null || viewerPref.ageMax != null) {
    totalWeight += 25;
    const min = viewerPref.ageMin ?? 18;
    const max = viewerPref.ageMax ?? 80;
    if (age >= min && age <= max) earnedWeight += 25;
    else if (Math.abs(age - min) <= 2 || Math.abs(age - max) <= 2) {
      earnedWeight += 12;
    }
  }

  // Height preference (weight 15)
  if (
    candidate.heightCm &&
    (viewerPref.heightMinCm != null || viewerPref.heightMaxCm != null)
  ) {
    totalWeight += 15;
    const minH = viewerPref.heightMinCm ?? 120;
    const maxH = viewerPref.heightMaxCm ?? 230;
    if (candidate.heightCm >= minH && candidate.heightCm <= maxH) {
      earnedWeight += 15;
    }
  }

  // Religion preference (weight 20)
  if (viewerPref.religions.length > 0) {
    totalWeight += 20;
    if (
      viewerPref.religions.some(
        (r) => r.toLowerCase() === candidate.religion.toLowerCase()
      )
    ) {
      earnedWeight += 20;
    }
  }

  // Location preference (weight 20)
  if (viewerPref.preferredLocations.length > 0) {
    totalWeight += 20;
    const locTokens = [candidate.city, candidate.state, candidate.country]
      .filter(Boolean)
      .map((s) => s!.toLowerCase());
    const matched = viewerPref.preferredLocations.some((pref) =>
      locTokens.some((token) => token.includes(pref.toLowerCase()))
    );
    if (matched) earnedWeight += 20;
  }

  // Education preference (weight 20)
  if (viewerPref.preferredEducation.length > 0 && candidate.highestEducation) {
    totalWeight += 20;
    const edu = candidate.highestEducation.toLowerCase();
    if (
      viewerPref.preferredEducation.some((e) => edu.includes(e.toLowerCase()))
    ) {
      earnedWeight += 20;
    }
  }

  if (totalWeight === 0) return 85;
  return Math.max(50, Math.min(99, Math.round((earnedWeight / totalWeight) * 100)));
}
