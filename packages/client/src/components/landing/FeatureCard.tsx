import type { LucideIcon } from 'lucide-react';

export interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  desc: string;
}

export function FeatureCard({ icon: Icon, title, desc }: FeatureCardProps) {
  return (
    <div className="flex gap-4 py-4">
      <Icon className="mt-1 h-5 w-5 shrink-0 text-moss-600" aria-hidden="true" />
      <div>
        <h3 className="text-base font-semibold text-moss-900">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-moss-700">{desc}</p>
      </div>
    </div>
  );
}
