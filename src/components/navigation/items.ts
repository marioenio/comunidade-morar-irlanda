import { Home, Users, BookOpen, Calendar, Trophy, HelpCircle, MessageSquare, Rocket, Key, Lightbulb, Compass, Radio, type LucideIcon } from 'lucide-react';
import { APP_CONFIG } from '@/config/app';
import type { FeatureAccess } from '@/contexts/SiteSettingsContext';

type FeatureKey = 'live_room' | 'activations' | 'roadmap' | 'showcase';
interface NavItem {
    name: string;
    href: string;
    icon: LucideIcon;
    premiumOnly?: boolean;
    featureKey?: FeatureKey;
}

const items: NavItem[] = [
    { name: 'Início', href: '/', icon: Home },
    { name: 'Explorar', href: '/explore', icon: Compass },
    { name: 'Salas', href: '/classrooms', icon: BookOpen },
    { name: 'Projetos', href: '/showcase', icon: Rocket, featureKey: 'showcase' },
    { name: 'Calendário', href: '/calendar', icon: Calendar, premiumOnly: true },
    { name: 'Membros', href: '/members', icon: Users },
    { name: 'Ranking', href: '/leaderboard', icon: Trophy },
    { name: 'Mensagens', href: '/messages', icon: MessageSquare, premiumOnly: true },
    { name: 'Ao vivo', href: '/live', icon: Radio, premiumOnly: true, featureKey: 'live_room' },
    { name: 'Ativações', href: '/activations', icon: Key, premiumOnly: true, featureKey: 'activations' },
    { name: 'Sugestões', href: '/roadmap', icon: Lightbulb, featureKey: 'roadmap' },
    { name: 'Guia', href: '/guide', icon: HelpCircle },
];

// Both menus use the same feature and membership rules, without changing the source items.
export function getNavigationItems(getFeatureAccess: (feature: FeatureKey) => FeatureAccess): NavItem[] {
    return items.flatMap(item => {
        if (item.href === '/leaderboard' && !APP_CONFIG.features.leaderboard) return [];
        if (!item.featureKey) return [{ ...item }];
        const access = getFeatureAccess(item.featureKey);
        return access === 'disabled' ? [] : [{ ...item, premiumOnly: access === 'premium_only' }];
    });
}
