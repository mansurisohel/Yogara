import { Instagram, Facebook, Twitter, Youtube } from 'lucide-react';

/**
 * Single source of truth for Yogara's social links, used by both the site
 * footer and the Contact page so the two never drift out of sync.
 */
export const SOCIAL_LINKS = [
  { icon: Instagram, label: 'Instagram', href: 'https://instagram.com' },
  { icon: Facebook, label: 'Facebook', href: 'https://facebook.com' },
  { icon: Twitter, label: 'Twitter', href: 'https://twitter.com' },
  { icon: Youtube, label: 'YouTube', href: 'https://youtube.com' },
];
