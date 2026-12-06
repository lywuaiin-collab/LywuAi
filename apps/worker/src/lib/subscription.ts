export interface UserPlanInfo {
  plan: 'free' | 'starter' | 'pro' | 'business';
  status: 'active' | 'inactive' | 'past_due' | 'cancelled';
  isPro: boolean;
  isBusiness: boolean;
  isStarter: boolean;
  canPublish: boolean;
  maxMediaItems: number;
  trial: {
    active: boolean;
    days_left: number;
    expired: boolean;
    expires_at: string;
  };
}

/**
 * LywuAi pricing strategy:
 * - Free tier: Basic website building, 10 AI generations/day, no custom domain
 * - Starter: $0.99/month (intro price) - Custom domain + unlimited AI
 * - Pro: $2.99/month (standard) - All features including AI Receptionist
 * - Business: $9.99/month - Team features (coming soon)
 * 
 * All plans include: 4 templates, WhatsApp CTAs, contact forms
 */
export async function getUserPlanInfo(db: D1Database, userId: string): Promise<UserPlanInfo> {
  // Fetch user's subscription from database
  const stmt = db.prepare(`
    SELECT plan, status, current_period_end 
    FROM subscriptions 
    WHERE owner_id = ? AND status = 'active'
    ORDER BY current_period_end DESC 
    LIMIT 1
  `);
  
  const result = await stmt.bind(userId).first();
  
  if (!result) {
    // Free tier user
    return {
      plan: 'free',
      status: 'active',
      isPro: false,
      isBusiness: false,
      isStarter: false,
      canPublish: false, // Free users get 24-hour preview only
      maxMediaItems: 3,
      trial: {
        active: true,
        days_left: 7,
        expired: false,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
    };
  }
  
  const plan = result.plan as 'starter' | 'pro' | 'business';
  const isPro = plan === 'pro' || plan === 'business';
  const isBusiness = plan === 'business';
  const isStarter = plan === 'starter';
  
  return {
    plan,
    status: result.status as 'active' | 'inactive' | 'past_due' | 'cancelled',
    isPro,
    isBusiness,
    isStarter,
    canPublish: isPro || isStarter,
    maxMediaItems: isPro ? 10 : isStarter ? 5 : 3,
    trial: {
      active: false,
      days_left: 0,
      expired: true,
      expires_at: '2000-01-01T00:00:00.000Z',
    },
  };
}

/**
 * Check if user has access to a specific feature
 */
export function hasFeatureAccess(userPlan: UserPlanInfo, feature: string): boolean {
  const freeFeatures = ['edit', 'preview', 'templates', 'ai_generate'];
  const starterFeatures = ['publish', 'custom_domain', 'unlimited_ai'];
  const proFeatures = ['ai_receptionist', 'max_media_10', 'badge_removal', 'submissions'];
  const businessFeatures = ['team_accounts', 'analytics', 'custom_branding'];
  
  if (freeFeatures.includes(feature)) return true;
  if (userPlan.isStarter && starterFeatures.includes(feature)) return true;
  if (userPlan.isPro && proFeatures.includes(feature)) return true;
  if (userPlan.isBusiness && businessFeatures.includes(feature)) return true;
  
  return false;
}

/**
 * Get monthly price for a plan
 */
export function getPlanPrice(plan: 'free' | 'starter' | 'pro' | 'business'): number {
  const prices: Record<typeof plan, number> = {
    free: 0,
    starter: 0.99,
    pro: 2.99,
    business: 9.99,
  };
  return prices[plan];
}

/**
 * Get billing period in days
 */
export function getBillingPeriod(plan: 'free' | 'starter' | 'pro' | 'business'): 'monthly' | 'yearly' | null {
  // Return null for free tier
  if (plan === 'free') return null;
  return 'monthly';
}
