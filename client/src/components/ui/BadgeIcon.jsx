import { Sprout, Footprints, Target, Award, Trophy, Crown, Flame, Timer, Map, Sparkles, Wind } from 'lucide-react';

/**
 * Badges and milestones store an icon NAME ("footprints", "flame", …) in the database.
 * Rendering that value as text printed the word itself inside the badge, so this one component
 * turns the name into the matching icon everywhere (Journey, Profile, Dashboard).
 * An emoji stored as the icon is still shown as an emoji; anything unknown falls back to a medal.
 */
export const BADGE_ICONS = {
  footprints: Footprints, flame: Flame, award: Award, map: Map, trophy: Trophy, star: Sparkles,
  wind: Wind, target: Target, sprout: Sprout, crown: Crown, timer: Timer,
};

export const isIconName = (v) => typeof v === 'string' && /^[a-z][a-z0-9-]*$/i.test(v.trim());

export default function BadgeIcon({ name, className = 'h-6 w-6' }) {
  const key = typeof name === 'string' ? name.trim().toLowerCase() : '';
  const Icon = BADGE_ICONS[key];
  if (Icon) return <Icon className={className} aria-hidden="true" />;
  if (name && !isIconName(name)) return <span aria-hidden="true" className="text-xl leading-none">{name}</span>; // emoji
  return <Award className={className} aria-hidden="true" />;
}
