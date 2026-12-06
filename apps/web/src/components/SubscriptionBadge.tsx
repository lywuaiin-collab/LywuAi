import React from 'react';
import { Zap, Crown, Gift } from 'lucide-react';
import type { Subscription, TrialStatus } from '@lywuai/shared';

interface SubscriptionBadgeProps {
  subscription?: Subscription | null;
  trial?: TrialStatus | null;
  onUpgrade?: () => void;
}

export const SubscriptionBadge: React.FC<SubscriptionBadgeProps> = ({ 
  subscription, 
  trial, 
  onUpgrade: _onUpgrade 
}) => {
  const isPro = subscription?.plan === 'pro' || subscription?.plan === 'business';
  const isStarter = subscription?.plan === 'starter';
  
  if (isPro) {
    return (
      <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold text-xs bg-indigo-50 border border-indigo-200 text-indigo-700 shadow-xs">
        <Crown size={13} className="text-indigo-600" />
        <span>Pro $2.99/mo</span>
      </div>
    );
  }
  
  if (isStarter) {
    return (
      <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 shadow-xs">
        <Zap size={13} className="text-emerald-600" />
        <span>Starter $0.99/mo</span>
      </div>
    );
  }
  
  // Free tier with trial
  if (trial?.active && !trial.expired) {
    return (
      <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold text-xs bg-amber-50 border border-amber-200 text-amber-700 shadow-xs">
        <Gift size={13} className="text-amber-600" />
        <span>Free Trial {trial.days_left}d</span>
      </div>
    );
  }
  
  // Regular free tier
  return (
    <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold text-xs bg-slate-100 border border-slate-200 text-slate-600 shadow-xs">
      <span>Free Tier</span>
    </div>
  );
};
