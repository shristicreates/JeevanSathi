'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

export function PartnerSearchBar() {
  const router = useRouter();
  const [lookingFor, setLookingFor] = useState('female');
  const [ageFrom, setAgeFrom] = useState('23');
  const [ageTo, setAgeTo] = useState('32');
  const [religion, setReligion] = useState('');
  const [community, setCommunity] = useState('');
  const [motherTongue, setMotherTongue] = useState('');
  const [country, setCountry] = useState('');
  const [location, setLocation] = useState('');
  const [education, setEducation] = useState('');
  const [occupation, setOccupation] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (lookingFor) params.set('gender', lookingFor);
    if (ageFrom) params.set('ageMin', ageFrom);
    if (ageTo) params.set('ageMax', ageTo);
    if (religion) params.set('religion', religion);
    if (community) params.set('community', community);
    if (motherTongue) params.set('motherTongue', motherTongue);
    if (country) params.set('country', country);
    if (location) params.set('city', location);
    if (education) params.set('education', education);
    if (occupation) params.set('occupation', occupation);

    router.push(`/browse?${params.toString()}`);
  };

  return (
    <section
      aria-label="Partner Search"
      className="relative z-20 mx-auto -mt-10 max-w-6xl px-4 sm:px-6 lg:px-8"
    >
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-border-soft bg-white p-6 shadow-luxury sm:p-8"
      >
        <div className="mb-5 flex flex-col justify-between gap-2 border-b border-border-soft pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-xl font-semibold text-charcoal sm:text-2xl">
              Begin Your Partner Search
            </h2>
            <p className="text-xs text-muted">
              Filter by compatibility criteria to discover thoughtfully matched
              profiles
            </p>
          </div>
          <span className="text-xs font-medium text-burgundy">
            100% Privacy-Respecting Search
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            label="Looking For"
            value={lookingFor}
            onChange={(e) => setLookingFor(e.target.value)}
            options={[
              { label: 'Bride (Female)', value: 'female' },
              { label: 'Groom (Male)', value: 'male' },
            ]}
          />
          <div className="grid grid-cols-2 gap-2.5">
            <Input
              label="Age From"
              type="number"
              min={18}
              max={70}
              value={ageFrom}
              onChange={(e) => setAgeFrom(e.target.value)}
            />
            <Input
              label="Age To"
              type="number"
              min={18}
              max={75}
              value={ageTo}
              onChange={(e) => setAgeTo(e.target.value)}
            />
          </div>
          <Select
            label="Religion"
            value={religion}
            onChange={(e) => setReligion(e.target.value)}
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
            placeholder="e.g. Brahmin, Newar"
            value={community}
            onChange={(e) => setCommunity(e.target.value)}
          />
          <Select
            label="Mother Tongue"
            value={motherTongue}
            onChange={(e) => setMotherTongue(e.target.value)}
            placeholder="Any Language"
            options={[
              { label: 'Nepali', value: 'Nepali' },
              { label: 'Hindi', value: 'Hindi' },
              { label: 'Newari', value: 'Newari' },
              { label: 'Punjabi', value: 'Punjabi' },
              { label: 'English', value: 'English' },
              { label: 'Bengali', value: 'Bengali' },
            ]}
          />

          <Select
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="Any Country"
            options={[
              { label: 'Nepal', value: 'Nepal' },
              { label: 'India', value: 'India' },
              { label: 'United Kingdom', value: 'United Kingdom' },
              { label: 'United States', value: 'United States' },
              { label: 'Australia', value: 'Australia' },
              { label: 'Canada', value: 'Canada' },
            ]}
          />
          <Input
            label="State / City"
            placeholder="e.g. Kathmandu, Mumbai"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <Select
            label="Education"
            value={education}
            onChange={(e) => setEducation(e.target.value)}
            placeholder="Any Education"
            options={[
              { label: 'Bachelors', value: 'Bachelors' },
              { label: 'Masters / MBA', value: 'Master' },
              { label: 'Medical / MD', value: 'MD' },
              { label: 'Law / LLM', value: 'LLM' },
              { label: 'Doctorate / PhD', value: 'PhD' },
            ]}
          />
          <Input
            label="Occupation"
            placeholder="e.g. Doctor, Architect"
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
          />
          <div className="flex items-end">
            <Button type="submit" variant="primary" size="md" fullWidth className="h-[42px]">
              <Search className="h-4 w-4" />
              Search Matches
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
