/**
 * Vezapp Branding Configuration
 * Single source of truth for company logo, colors, and static asset paths.
 */

export const BRANDING = {
  appName: 'Vezapp Assessment Platform',
  companyName: 'Vezapp Solutions LLP',
  logoPath: '/branding/vezapp-logo.png',
  
  // Brand colors (Vezapp Teal sampled directly from company logo)
  colors: {
    accent: '#18E6D2',
    accentHover: '#14C4B3',
    accentLight: '#E6FAF8',
    
    // Accessibility: dark charcoal for body text against white/light-grey base
    textPrimary: '#1F2937',   // Dark charcoal
    textMuted: '#6B7280',     // Medium grey
    bgPrimary: '#FFFFFF',
    bgSecondary: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
} as const;
