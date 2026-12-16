'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Filter, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ProfileCard } from '@/components/profiles/ProfileCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ProfileCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { DEMO_PROFILES } from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';
import { MemberProfile } from '@/types';

interface FiltersState {
  gender: string;
  ageMin: string;
  ageMax: string;
  heightMin: string;
  heightMax: string;
  religion: string;
  community: string;
  motherTongue: string;
  education: string;
  occupation: string;
  incomeMin: string;
  country: string;
  city: string;
  maritalStatus: string;
  createdBy: string;
  sort: string;
}

const EMPTY_FILTERS: FiltersState = {
  gender: '',
  ageMin: '',
  ageMax: '',
  heightMin: '',
  heightMax: '',
  religion: '',
  community: '',
  motherTongue: '',
  education: '',
  occupation: '',
  incomeMin: '',
  country: '',
  city: '',
  maritalStatus: '',
  createdBy: '',
  sort: 'newest',
};

function filterDemoProfiles(
  list: MemberProfile[],
  filters: FiltersState
): MemberProfile[] {
  return list.filter((p) => {
    if (filters.gender && p.gender !== filters.gender) return false;
    if (filters.ageMin && p.age < Number(filters.ageMin)) return false;
    if (filters.ageMax && p.age > Number(filters.ageMax)) return false;
    if (filters.heightMin && (p.heightCm ?? 0) < Number(filters.heightMin))
      return false;
    if (filters.heightMax && (p.heightCm ?? 999) > Number(filters.heightMax))
      return false;
    if (
      filters.religion &&
      !p.religion.toLowerCase().includes(filters.religion.toLowerCase())
    )
      return false;
    if (
      filters.community &&
      !(p.community || '').toLowerCase().includes(filters.community.toLowerCase())
    )
      return false;
    if (
      filters.motherTongue &&
      !(p.motherTongue || '')
        .toLowerCase()
        .includes(filters.motherTongue.toLowerCase())
    )
      return false;
    if (
      filters.education &&
      !(p.highestEducation || '')
        .toLowerCase()
        .includes(filters.education.toLowerCase())
    )
      return false;
    if (
      filters.occupation &&
      !(p.occupation || '')
        .toLowerCase()
        .includes(filters.occupation.toLowerCase())
    )
      return false;
    if (
      filters.country &&
      !p.country.toLowerCase().includes(filters.country.toLowerCase())
    )
      return false;
    if (
      filters.city &&
      !`${p.city || ''} ${p.state || ''}`
        .toLowerCase()
        .includes(filters.city.toLowerCase())
    )
      return false;
    if (filters.maritalStatus && p.maritalStatus !== filters.maritalStatus)
      return false;
    if (filters.createdBy && p.createdBy !== filters.createdBy) return false;
    return true;
  });
}

function BrowseContent() {
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<FiltersState>(() => ({
    ...EMPTY_FILTERS,
    gender: searchParams.get('gender') || '',
    ageMin: searchParams.get('ageMin') || '',
    ageMax: searchParams.get('ageMax') || '',
    religion: searchParams.get('religion') || '',
    community: searchParams.get('community') || '',
    motherTongue: searchParams.get('motherTongue') || '',
    country: searchParams.get('country') || '',
    city: searchParams.get('city') || '',
    education: searchParams.get('education') || '',
    occupation: searchParams.get('occupation') || '',
  }));

  const [page, setPage] = useState(1);
  const [profiles, setProfiles] = useState<MemberProfile[]>(DEMO_PROFILES);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(DEMO_PROFILES.length);
  const [loading, setLoading] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const updateFilter = (key: keyof FiltersState, value: string) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearAllFilters = () => {
    setPage(1);
    setFilters(EMPTY_FILTERS);
  };

  useEffect(() => {
    let active = true;
    const fetchProfiles = async () => {
      setLoading(true);
      const query = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v) query.set(k, v);
      });
      query.set('page', String(page));
      query.set('limit', '9');

      try {
        const res = await apiRequest<{
          success: boolean;
          data: {
            items: MemberProfile[];
            pagination: { total: number; totalPages: number };
          };
        }>(`/profiles/search?${query.toString()}`);

        if (!active) return;
        if (res.data.items.length > 0 || res.data.pagination.total > 0) {
          setProfiles(res.data.items);
          setTotalCount(res.data.pagination.total);
          setTotalPages(res.data.pagination.totalPages);
        } else {
          // If DB has 0 seeded rows yet, keep filtered demo preview clean
          const filtered = filterDemoProfiles(DEMO_PROFILES, filters);
          setProfiles(filtered);
          setTotalCount(filtered.length);
          setTotalPages(1);
        }
      } catch {
        if (!active) return;
        const filtered = filterDemoProfiles(DEMO_PROFILES, filters);
        setProfiles(filtered);
        setTotalCount(filtered.length);
        setTotalPages(1);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProfiles();
    return () => {
      active = false;
    };
  }, [filters, page]);

  const activeChips = useMemo(() => {
    const labels: Record<string, string> = {
      gender: 'Looking For',
      ageMin: 'Min Age',
      ageMax: 'Max Age',
      heightMin: 'Min Height (cm)',
      heightMax: 'Max Height (cm)',
      religion: 'Religion',
      community: 'Community',
      motherTongue: 'Mother Tongue',
      education: 'Education',
      occupation: 'Occupation',
      incomeMin: 'Min Income',
      country: 'Country',
      city: 'Location',
      maritalStatus: 'Marital Status',
      createdBy: 'Created By',
    };
    return Object.entries(filters)
      .filter(([k, v]) => v && k !== 'sort')
      .map(([k, v]) => ({
        key: k as keyof FiltersState,
        label: `${labels[k] || k}: ${v}`,
      }));
  }, [filters]);

  const filterSidebar = (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-border-soft pb-3">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-charcoal">
          <Filter className="h-4 w-4 text-burgundy" />
          Refine Matches
        </h2>
        <button
          type="button"
          onClick={clearAllFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-burgundy hover:underline cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Clear All
        </button>
      </div>

      <Select
        label="Looking For"
        value={filters.gender}
        onChange={(e) => updateFilter('gender', e.target.value)}
        placeholder="All Profiles"
        options={[
          { label: 'Bride (Female)', value: 'female' },
          { label: 'Groom (Male)', value: 'male' },
        ]}
      />

      <div className="grid grid-cols-2 gap-2.5">
        <Input
          label="Age Min"
          type="number"
          min={18}
          max={75}
          value={filters.ageMin}
          onChange={(e) => updateFilter('ageMin', e.target.value)}
          placeholder="21"
        />
        <Input
          label="Age Max"
          type="number"
          min={18}
          max={80}
          value={filters.ageMax}
          onChange={(e) => updateFilter('ageMax', e.target.value)}
          placeholder="35"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <Input
          label="Height Min (cm)"
          type="number"
          value={filters.heightMin}
          onChange={(e) => updateFilter('heightMin', e.target.value)}
          placeholder="150"
        />
        <Input
          label="Height Max (cm)"
          type="number"
          value={filters.heightMax}
          onChange={(e) => updateFilter('heightMax', e.target.value)}
          placeholder="190"
        />
      </div>

      <Select
        label="Religion"
        value={filters.religion}
        onChange={(e) => updateFilter('religion', e.target.value)}
        placeholder="Any Religion"
        options={[
          { label: 'Hindu', value: 'Hindu' },
          { label: 'Buddhist', value: 'Buddhist' },
          { label: 'Muslim', value: 'Muslim' },
          { label: 'Christian', value: 'Christian' },
          { label: 'Sikh', value: 'Sikh' },
          { label: 'Jain', value: 'Jain' },
        ]}
      />

      <Input
        label="Community"
        value={filters.community}
        onChange={(e) => updateFilter('community', e.target.value)}
        placeholder="e.g. Brahmin, Newar"
      />

      <Input
        label="Mother Tongue"
        value={filters.motherTongue}
        onChange={(e) => updateFilter('motherTongue', e.target.value)}
        placeholder="e.g. Nepali, Hindi"
      />

      <Input
        label="Education"
        value={filters.education}
        onChange={(e) => updateFilter('education', e.target.value)}
        placeholder="e.g. MBA, MD, MSc"
      />

      <Input
        label="Occupation"
        value={filters.occupation}
        onChange={(e) => updateFilter('occupation', e.target.value)}
        placeholder="e.g. Doctor, Architect"
      />

      <Input
        label="Minimum Annual Income"
        type="number"
        value={filters.incomeMin}
        onChange={(e) => updateFilter('incomeMin', e.target.value)}
        placeholder="e.g. 1500000"
      />

      <Input
        label="Country"
        value={filters.country}
        onChange={(e) => updateFilter('country', e.target.value)}
        placeholder="e.g. Nepal, India"
      />

      <Input
        label="City / State"
        value={filters.city}
        onChange={(e) => updateFilter('city', e.target.value)}
        placeholder="e.g. Kathmandu, Mumbai"
      />

      <Select
        label="Marital Status"
        value={filters.maritalStatus}
        onChange={(e) => updateFilter('maritalStatus', e.target.value)}
        placeholder="Any Status"
        options={[
          { label: 'Never Married', value: 'never_married' },
          { label: 'Divorced', value: 'divorced' },
          { label: 'Widowed', value: 'widowed' },
          { label: 'Awaiting Divorce', value: 'awaiting_divorce' },
        ]}
      />

      <Select
        label="Profile Created By"
        value={filters.createdBy}
        onChange={(e) => updateFilter('createdBy', e.target.value)}
        placeholder="Anyone"
        options={[
          { label: 'Self', value: 'self' },
          { label: 'Parent', value: 'parent' },
          { label: 'Sibling', value: 'sibling' },
          { label: 'Relative', value: 'relative' },
          { label: 'Friend', value: 'friend' },
        ]}
      />
    </div>
  );

  return (
    <main className="mx-auto max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border-soft pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
            Discover Compatibility
          </span>
          <h1 className="mt-1 font-heading text-3xl font-bold text-charcoal sm:text-4xl">
            Browse Profiles
          </h1>
          <p className="mt-1 text-sm text-muted">
            Showing {totalCount} compatible profile{totalCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen((v) => !v)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>
          <div className="w-48">
            <Select
              aria-label="Sort profiles"
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              options={[
                { label: 'Sort: Newest', value: 'newest' },
                { label: 'Sort: Recently Active', value: 'active' },
                { label: 'Sort: Most Viewed', value: 'views' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => updateFilter(chip.key, '')}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-pink/50 bg-rose-soft/70 px-3 py-1 text-xs font-medium text-burgundy transition hover:bg-rose-soft cursor-pointer"
            >
              <span>{chip.label}</span>
              <X className="h-3.5 w-3.5" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-muted hover:text-burgundy cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      )}

      {/* Mobile Collapsible Filter Panel */}
      {mobileFiltersOpen && (
        <aside className="mt-6 rounded-3xl border border-border-soft bg-white p-6 shadow-card lg:hidden">
          {filterSidebar}
        </aside>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left Sidebar Filters (Desktop) */}
        <aside className="hidden rounded-3xl border border-border-soft bg-white p-6 shadow-card lg:col-span-3 lg:block lg:self-start">
          {filterSidebar}
        </aside>

        {/* Right Profile Listing Grid */}
        <section className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProfileCardSkeleton key={i} />
              ))}
            </div>
          ) : profiles.length === 0 ? (
            <EmptyState
              title="No matching profiles found"
              description="Try widening your age range or clearing one or two filters to discover more compatible matches."
              action={
                <Button variant="primary" onClick={clearAllFilters}>
                  Reset All Filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {profiles.map((profile) => (
                  <ProfileCard key={profile.id} profile={profile} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-xs font-medium text-muted">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default function BrowseProfilesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-7xl flex-1 p-10" />}>
        <BrowseContent />
      </Suspense>
      <Footer />
    </div>
  );
}
