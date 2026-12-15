'use client'

import {
  Users,
  Shield,
  MessageSquare,
  Clock,
  Download,
  FileSignature,
  Ban,
  X,
} from 'lucide-react'
import {
  LayoutDashboard,
  MessageCircle,
  GraduationCap,
  FileBarChart,
  FileText,
  Lightbulb,
  HelpCircle,
  Ticket,
  ClipboardList,
  Calendar,
  Mail,
  Settings,
  BookOpen,
  PoundSterling,
  TrendingUp,
  Heart,
  Building2,
  MapPin,
  CreditCard,
  DollarSign,
  Sparkles,
  Palette,
  LayoutTemplate,
  Shapes,
  Grid3x3,
  FolderOpen,
  Library,
  ShieldCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import * as React from 'react'

import { NavMain } from '@/components/nav-main'
import { NavUser } from '@/components/nav-user'
import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { useAppSelector } from '@/store/hooks'
import { getAllowedRolesForPath } from '@/config/route-access'
import { isRoleAllowed, isAdminRole, normalizeRole } from '@/config/auth-roles'
import { isMasterAdmin } from '@/utils/permissions'
import Image from 'next/image'
import { useTranslations } from 'next-intl'

type SidebarItem = {
  title: string
  url: string
  icon?: LucideIcon
  items?: SidebarItem[]
  featureCode?: string  // Feature code required for subscription-based access
  isFree?: boolean      // If true, always visible regardless of subscription
}

type SidebarGroup = {
  label: string
  items: SidebarItem[]
}

/**
 * NOTE: All menu items are currently set to isFree: true
 * This means all features are visible to all users regardless of subscription.
 * 
 * To make a feature paid later:
 * 1. Remove isFree: true
 * 2. Add featureCode: 'YOUR_FEATURE_CODE'
 * 3. Map the feature to subscription plans (if feature gating is re-enabled)
 * 
 * See FEATURE_VISIBILITY_GUIDE.md for detailed instructions.
 */
const data: {
  learner: null
  navGroups: SidebarGroup[]
} = {
  learner: null,
  navGroups: [
    {
      label: 'Dashboards',
      items: [
        {
          title: 'Dashboard',
          url: '/dashboard',
          icon: LayoutDashboard,
          isFree: true, // Always visible
        },
        // {
        //   title: "Dashboard 2",
        //   url: "/dashboard-2",
        //   icon: LayoutPanelLeft,
        // },
      ],
    },
    {
      label: 'Learner',
      items: [
        // {
        //   title: "Mail",
        //   url: "/dashboard/mail",
        //   icon: Mail,
        // },
        // {
        //   title: "Tasks",
        //   url: "/dashboard/tasks",
        //   icon: CheckSquare,
        // },
        // {
        //   title: "Chat",
        //   url: "/dashboard/chat",
        //   icon: MessageCircle,
        // },
        // {
        //   title: "Calendar",
        //   url: "/dashboard/calendar",
        //   icon: Calendar,
        // },
        // {
        //   title: "Users",
        //   url: "/dashboard/users",
        //   icon: Users,
        // },
        {
          title: 'CPD',
          url: '/cpd',
          icon: GraduationCap,
          isFree: true, // TODO: Configure later if needed
        },
        {
          title: 'Forum',
          url: '/forum',
          icon: MessageCircle,
          isFree: true, // TODO: Configure later if needed
        },
        {
          title: 'Skills Scan',
          url: '/skills-scan',
          icon: FileBarChart,
          isFree: true, // TODO: Make paid later - remove isFree and add featureCode: 'SKILLS_SCAN'
        },
        {
          title: 'Forms',
          url: '/learner-forms',
          icon: FileText,
          isFree: true, // Basic forms are free
        },
        {
          title: 'Propose Your Innovations',
          url: '/propose-your-innovations',
          icon: Lightbulb,
          isFree: true, // TODO: Configure later if needed
        },
        // {
        //   title: 'Support',
        //   url: '/support',
        //   icon: HelpCircle,
        //   isFree: true, // Basic support is free
        // },
        // {
        //   title: 'Tickets',
        //   url: '/tickets',
        //   icon: Ticket,
        //   isFree: true,
        // },
        // {
        //   title: "Evidence Library",
        //   url: "/dashboard/evidence-library",
        //   icon: FolderOpen,
        // },
        // {
        //   title: "Module Unit Progress",
        //   url: "/dashboard/module-unit-progress",
        //   icon: BookOpen,
        // },
        // {
        //   title: "Learning Plan",
        //   url: "/dashboard/learning-plan",
        //   icon: Calendar,
        // },
        // {
        //   title: "Course Resources",
        //   url: "/dashboard/course-resources",
        //   icon: BookOpen,
        // },
        // {
        //   title: "Learners Documents to Sign",
        //   url: "/dashboard/learners-documents-to-sign",
        //   icon: FileSignature,
        // },
        // {
        //   title: "Resources",
        //   url: "/dashboard/resources",
        //   icon: BookOpen,
        // },
        // {
        //   title: "Health and Wellbeing",
        //   url: "/dashboard/health-wellbeing",
        //   icon: Heart,
        // },
        // {
        //   title: "Time Log",
        //   url: "/dashboard/time-log",
        //   icon: Clock,
        // },
        // {
        //   title: 'Surveys',
        //   url: '/surveys',
        //   icon: ClipboardList,
        // },
      ],
    },
    {
      label: 'Admin',
      items: [
        {
          title: 'Admin Management',
          url: '/admin',
          icon: Settings,
          items: [
            {
              title: 'Admin',
              url: '/admin',
              icon: Settings,
            },
            {
              title: 'Funding Bands',
              url: '/funding-bands',
              icon: PoundSterling,
              isFree: true,
            },
            {
              title: 'Default Review Weeks',
              url: '/default-review-weeks',
              icon: Calendar,
            },
            {
              title: 'Automatic Mail Control',
              url: '/automatic-mail-control',
              icon: Mail,
            },
            {
              title: 'Caseload Management',
              url: '/caseload',
              icon: Users,
            },
            {
              title: 'Forms',
              url: '/forms',
              icon: FileText,
            },
            {
              title: 'Session Types',
              url: '/session-types',
              icon: Clock,
            },
            {
              title: 'Exclude From Overall Progress',
              url: '/progress-exclusion',
              icon: Ban,
            },
          ],
        },
        // {
        //   title: "Pricing",
        //   url: "/pricing",
        //   icon: CreditCard,
        // },
        {
          title: 'Forum',
          url: '/forum',
          icon: MessageCircle,
        },
        {
          title: 'Calendar',
          url: '/calendar',
          icon: Calendar,
        },
        {
          title: 'Course Management',
          url: '/course-builder',
          icon: BookOpen,
          items: [
            {
              title: 'Course Builder',
              url: '/course-builder',
              icon: BookOpen,
            },
            {
              title: 'Wellbeing Resources',
              url: '/wellbeing',
              icon: Heart,
            },
            {
              title: 'Supplementary Training',
              url: '/sup-training',
              icon: BookOpen,
            },
          ],
        },
        {
          title: 'Locker Studio',
          url: '/locker-studio',
          icon: Palette,
          items: [
            {
              title: 'Overview',
              url: '/locker-studio',
              icon: Palette,
            },
            {
              title: 'Open Editor',
              url: '/locker-studio/open',
              icon: LayoutTemplate,
            },
            {
              title: 'Template Library',
              url: '/locker-studio/templates',
              icon: Library,
            },
            {
              title: 'My Designs',
              url: '/locker-studio/designs',
              icon: FolderOpen,
            },
            {
              title: 'Manage Templates',
              url: '/locker-studio/manage-templates',
              icon: ShieldCheck,
            },
            {
              title: 'Graphics & Elements',
              url: '/locker-studio/assets',
              icon: Shapes,
            },
            {
              title: 'Frames & Grids',
              url: '/locker-studio/layouts',
              icon: Grid3x3,
            },
            {
              title: 'Studio Settings',
              url: '/locker-studio/settings',
              icon: Settings,
            },
          ],
        },
        {
          title: 'Surveys',
          url: '/surveys',
          icon: ClipboardList,
        },
        {
          title: 'AI Assistant',
          url: '/assistant',
          icon: Sparkles,
        },
        {
          title: 'Quality Assurance',
          url: '/qa-sample-plan',
          icon: ClipboardList,
          items: [
            {
              title: 'QA Sample Plan',
              url: '/qa-sample-plan',
              icon: ClipboardList,
            },
            {
              title: 'Trainer Risk Rating',
              url: '/trainer-risk-rating',
              icon: TrendingUp,
            },
            {
              title: 'IQA Maintain Questions',
              url: '/iqa-questions',
              icon: HelpCircle,
            },
          ],
        },
        {
          title: 'Reports',
          url: '/timelog-export',
          icon: FileBarChart,
          items: [
            {
              title: 'Timelog Data Export',
              url: '/timelog-export',
              icon: Download,
              isFree: true, // TODO: Make paid later - remove isFree and add featureCode: 'DATA_EXPORT'
            },
            {
              title: 'Awaiting Signature',
              url: '/awaiting-signature',
              icon: FileSignature,
            },
            {
              title: 'Gateway Report',
              url: '/gateway-report',
              icon: FileBarChart,
              isFree: true, // TODO: Make paid later - remove isFree and add featureCode: 'ADVANCED_REPORTS'
            },
          ],
        },
        {
          title: 'Safeguarding',
          url: '/safeguarding',
          icon: Shield,
        },
        {
          title: 'Resources',
          url: '/resources',
          icon: BookOpen,
        },
        {
          title: 'Acknowledge Message',
          url: '/acknowledge-message',
          icon: MessageSquare,
        },
        {
          title: 'Learner Management',
          url: '/learners',
          icon: Users,
        },
        {
          title: 'Propose Your Innovations',
          url: '/propose-your-innovations',
          icon: Lightbulb,
        },
        // {
        //   title: 'Support',
        //   url: '/support',
        //   icon: HelpCircle,
        // },
        {
          title: 'Tickets',
          url: '/tickets',
          icon: Ticket,
        },
      ],
    },
    {
      label: 'Master Admin',
      items: [
        {
          title: 'Organisations',
          url: '/organisations',
          icon: Building2,
        },
        {
          title: 'Centres',
          url: '/centres',
          icon: MapPin,
        },
        {
          title: 'Locker Studio',
          url: '/locker-studio',
          icon: Palette,
          items: [
            {
              title: 'Overview',
              url: '/locker-studio',
              icon: Palette,
            },
            {
              title: 'Open Editor',
              url: '/locker-studio/open',
              icon: LayoutTemplate,
            },
            {
              title: 'Template Library',
              url: '/locker-studio/templates',
              icon: Library,
            },
            {
              title: 'My Designs',
              url: '/locker-studio/designs',
              icon: FolderOpen,
            },
            {
              title: 'Manage Templates',
              url: '/locker-studio/manage-templates',
              icon: ShieldCheck,
            },
            {
              title: 'Graphics & Elements',
              url: '/locker-studio/assets',
              icon: Shapes,
            },
            {
              title: 'Frames & Grids',
              url: '/locker-studio/layouts',
              icon: Grid3x3,
            },
            {
              title: 'Studio Settings',
              url: '/locker-studio/settings',
              icon: Settings,
            },
          ],
        },
        {
          title: 'Course Builder',
          url: '/course-builder',
          icon: BookOpen,
        },
        {
          title: 'Subscriptions',
          url: '/subscriptions',
          icon: CreditCard,
        },
        {
          title: 'Payments',
          url: '/payments',
          icon: DollarSign,
        },
        {
          title: 'Audit Logs',
          url: '/audit-logs',
          icon: FileText,
        },
        {
          title: 'Tickets',
          url: '/tickets',
          icon: Ticket,
        },
        {
          title: 'System Admins',
          url: '/system-admin',
          icon: Shield,
        },
        {
          title: 'Account Managers',
          url: '/account-manager',
          icon: Users,
        },
        {
          title: 'Users',
          url: '/users',
          icon: Users,
        },
        {
          title: 'Propose Your Innovations',
          url: '/propose-your-innovations',
          icon: Lightbulb,
        }
      ],
    },
    {
      label: 'Phoenix Team',
      items: [
        {
          title: 'Tickets',
          url: '/tickets',
          icon: Ticket,
          isFree: true,
        },
      ],
    },
    {
      label: 'Account Manager',
      items: [
        {
          title: 'Organisations',
          url: '/organisations',
          icon: Building2,
        },
        {
          title: 'Centres',
          url: '/centres',
          icon: MapPin,
        },
        {
          title: 'Subscriptions',
          url: '/subscriptions',
          icon: CreditCard,
        },
        {
          title: 'Payments',
          url: '/payments',
          icon: DollarSign,
        },
        {
          title: 'Audit Logs',
          url: '/audit-logs',
          icon: FileText,
        },
        {
          title: 'System Admins',
          url: '/system-admin',
          icon: Shield,
        },
        {
          title: 'Account Managers',
          url: '/account-manager',
          icon: Users,
        },
        {
          title: 'Users',
          url: '/users',
          icon: Users,
        },
      ],
    },
    {
      label: 'Trainer',
      items: [
        {
          title: 'Learner Overview',
          url: '/learner-overview',
          icon: Users,
        },
        {
          title: 'Learner Management',
          url: '/learners',
          icon: GraduationCap,
        },
        {
          title: 'CPD',
          url: '/cpd',
          icon: GraduationCap,
        },
        {
          title: 'Calendar',
          url: '/calendar',
          icon: Calendar,
        },
        {
          title: 'Forum',
          url: '/forum',
          icon: MessageCircle,
        },
        {
          title: 'Resources',
          url: '/resources',
          icon: BookOpen,
        },
        {
          title: 'Learner Forms',
          url: '/learners-forms',
          icon: FileText,
        },
        {
          title: 'Propose Your Innovations',
          url: '/propose-your-innovations',
          icon: Lightbulb,
        },
        // {
        //   title: 'Support',
        //   url: '/support',
        //   icon: HelpCircle,
        // },
        {
          title: 'Tickets',
          url: '/tickets',
          icon: Ticket,
        },
      ],
    },
    {
      label: 'IQA',
      items: [
        {
          title: 'Learner Management',
          url: '/learners',
          icon: GraduationCap,
        },
        {
          title: 'QA Sample Plan',
          url: '/qa-sample-plan',
          icon: ClipboardList,
        },
        {
          title: 'CPD',
          url: '/cpd',
          icon: GraduationCap,
        },
        {
          title: 'Calendar',
          url: '/calendar',
          icon: Calendar,
        },
        {
          title: 'Forum',
          url: '/forum',
          icon: MessageCircle,
        },
        {
          title: 'Propose Your Innovations',
          url: '/propose-your-innovations',
          icon: Lightbulb,
        },
        // {
        //   title: 'Support',
        //   url: '/support',
        //   icon: HelpCircle,
        // },
      ],
    },
    {
      label: 'Employer',
      items: [
        {
          title: 'Learner Management',
          url: '/learners',
          icon: GraduationCap,
        },
        // {
        //   title: 'Support',
        //   url: '/support',
        //   icon: HelpCircle,
        // },
        {
          title: 'Tickets',
          url: '/tickets',
          icon: Ticket,
        },
        {
          title: 'Propose Your Innovations',
          url: '/propose-your-innovations',
          icon: Lightbulb,
        },
      ],
    },
    {
      label: 'EQA',
      items: [
        {
          title: 'Learner Management',
          url: '/learners',
          icon: GraduationCap,
        },
        // {
        //   title: 'Support',
        //   url: '/support',
        //   icon: HelpCircle,
        // },
        {
          title: 'Tickets',
          url: '/tickets',
          icon: Ticket,
        },
        {
          title: 'Propose Your Innovations',
          url: '/propose-your-innovations',
          icon: Lightbulb,
        },
      ],
    },
    // {
    //   label: "Pages",
    //   items: [
    //     {
    //       title: "Settings",
    //       url: "#",
    //       icon: Settings,
    //       items: [
    //         {
    //           title: "User Settings",
    //           url: "/dashboard/settings/user",
    //         },
    //         {
    //           title: "Account Settings",
    //           url: "/dashboard/settings/account",
    //         },
    //         {
    //           title: "Plans & Billing",
    //           url: "/dashboard/settings/billing",
    //         },
    //         {
    //           title: "Appearance",
    //           url: "/dashboard/settings/appearance",
    //         },
    //         {
    //           title: "Notifications",
    //           url: "/dashboard/settings/notifications",
    //         },
    //         {
    //           title: "Connections",
    //           url: "/dashboard/settings/connections",
    //         },
    //       ],
    //     },
    //     {
    //       title: "FAQs",
    //       url: "/dashboard/faqs",
    //       icon: HelpCircle,
    //     },
    //     {
    //       title: "Pricing",
    //       url: "/dashboard/pricing",
    //       icon: CreditCard,
    //     },
    //   ],
    // },
  ],
}



export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const user = useAppSelector((state) => state.auth.user)
  const userRole = useAppSelector((state) => state.auth.user?.role)
  const effectiveUserRole = normalizeRole(userRole) ?? userRole
  const learner = useAppSelector((state) => state.auth.learner)
  const tSidebar = useTranslations('sidebar')
  const { isMobile, setOpenMobile } = useSidebar()

  // MasterAdmin bypasses all feature checks
  const isMasterAdminUser = isMasterAdmin(user)

  const filteredNavGroups = React.useMemo(() => {
    const translateGroupLabel = (label: string): string => {
      switch (label) {
        case 'Dashboards':
          return tSidebar('groups.dashboards')
        case 'Learner':
          return tSidebar('groups.learner')
        case 'Admin':
          return tSidebar('groups.admin')
        case 'Master Admin':
          return tSidebar('groups.masterAdmin')
        case 'Trainer':
          return tSidebar('groups.trainer')
        case 'IQA':
          return tSidebar('groups.iqa')
        case 'Employer':
          return tSidebar('groups.employer')
        case 'EQA':
          return tSidebar('groups.eqa')
        case 'Account Manager':
          return tSidebar('groups.accountManager')
        default:
          return label
      }
    }

    const translateItemTitle = (title: string): string => {
      switch (title) {
        case 'Dashboard':
          return tSidebar('items.dashboard')
        case 'CPD':
          return tSidebar('items.cpd')
        case 'Forum':
          return tSidebar('items.forum')
        case 'Skills Scan':
          return tSidebar('items.skillsScan')
        case 'Forms':
          return tSidebar('items.forms')
        case 'Propose Your Innovations':
          return tSidebar('items.proposeInnovations')
        case 'Support':
          return tSidebar('items.support')
        case 'Tickets':
          return tSidebar('items.tickets')
        case 'Admin Management':
          return tSidebar('items.adminManagement')
        case 'Admin':
          return tSidebar('items.admin')
        case 'Course Management':
          return tSidebar('items.courseManagement')
        case 'Locker Studio':
          return tSidebar('items.lockerStudio')
        case 'Overview':
          return tSidebar('items.lockerStudioOverview')
        case 'Open Editor':
          return tSidebar('items.lockerStudioOpenEditor')
        case 'Template Library':
          return tSidebar('items.lockerStudioTemplateLibrary')
        case 'My Designs':
          return tSidebar('items.lockerStudioMyDesigns')
        case 'Manage Templates':
          return tSidebar('items.lockerStudioManageTemplates')
        case 'Templates':
          return tSidebar('items.lockerStudioTemplates')
        case 'Graphics & Elements':
          return tSidebar('items.lockerStudioAssets')
        case 'Frames & Grids':
          return tSidebar('items.lockerStudioLayouts')
        case 'Studio Settings':
          return tSidebar('items.lockerStudioSettings')
        case 'Calendar':
          return tSidebar('items.calendar')
        case 'Automatic Mail Control':
          return tSidebar('items.automaticMailControl')
        case 'Course Builder':
          return tSidebar('items.courseBuilder')
        case 'Surveys':
          return tSidebar('items.surveys')
        case 'AI Assistant':
          return tSidebar('items.aiAssistant')
        case 'Funding Bands':
          return tSidebar('items.fundingBands')
        case 'Trainer Risk Rating':
          return tSidebar('items.trainerRiskRating')
        case 'Wellbeing Resources':
          return tSidebar('items.wellbeingResources')
        case 'Supplementary Training':
          return tSidebar('items.supplementaryTraining')
        case 'QA Sample Plan':
          return tSidebar('items.qaSamplePlan')
        case 'Caseload Management':
          return tSidebar('items.caseloadManagement')
        case 'Safeguarding':
          return tSidebar('items.safeguarding')
        case 'Acknowledge Message':
          return tSidebar('items.acknowledgeMessage')
        case 'Default Review Weeks':
          return tSidebar('items.defaultReviewWeeks')
        case 'IQA Maintain Questions':
          return tSidebar('items.iqaQuestions')
        case 'Session Types':
          return tSidebar('items.sessionTypes')
        case 'Timelog Data Export':
          return tSidebar('items.timelogExport')
        case 'Awaiting Signature':
          return tSidebar('items.awaitingSignature')
        case 'Gateway Report':
          return tSidebar('items.gatewayReport')
        case 'Exclude From Overall Progress':
          return tSidebar('items.progressExclusion')
        case 'Learner Management':
          return tSidebar('items.learnerManagement')
        case 'Organisations':
          return tSidebar('items.organisations')
        case 'Centres':
          return tSidebar('items.centres')
        case 'Subscriptions':
          return tSidebar('items.subscriptions')
        case 'Payments':
          return tSidebar('items.payments')
        case 'Audit Logs':
          return tSidebar('items.auditLogs')
        case 'System Admins':
          return tSidebar('items.systemAdmins')
        case 'Account Managers':
          return tSidebar('items.accountManagers')
        case 'Users':
          return tSidebar('items.users')
        case 'Learner Overview':
          return tSidebar('items.learnerOverview')
        case 'Resources':
          return tSidebar('items.resources')
        case 'Learner Forms':
          return tSidebar('items.learnersForms')
        default:
          return title
      }
    }

    const filterItems = (items: SidebarItem[]): SidebarItem[] => {
      const results: SidebarItem[] = []

      for (const item of items) {
        const childItems = item.items ? filterItems(item.items) : undefined
        const hasChildren = Boolean(childItems?.length)
        const routeRoles =
          item.url && item.url.startsWith('/')
            ? getAllowedRolesForPath(item.url)
            : undefined
        const authorized = routeRoles
          ? isRoleAllowed(effectiveUserRole, routeRoles)
          : false

        // Check feature access if item has featureCode
        // For now, we'll pass items with featureCode through
        // and filter them in the NavMain component using FeatureAccessWrapper
        // MasterAdmin bypasses all checks
        let hasFeatureAccess = true
        if (item.featureCode && authorized && !isMasterAdminUser) {
          // Items with featureCode will be filtered by FeatureAccessWrapper
          // We'll pass them through here and filter in the render
          hasFeatureAccess = true // Will be checked in render
        }

        if (hasChildren) {
          const hasAccessibleChildren = childItems && childItems.length > 0
          if (hasAccessibleChildren && authorized) {
            results.push({
              ...item,
              items: childItems,
            })
          }
          continue
        }

        if (routeRoles && authorized && hasFeatureAccess) {
          results.push({
            ...item,
            items: undefined,
          })
        }
      }

      return results
    }

    // Filter groups based on user role
    const filteredGroups = data.navGroups.filter((group) => {
      // Show "Dashboards" group, but not for EQA role
      if (group.label === 'Dashboards') {
        return userRole !== 'EQA'
      }
      // Show "Admin" group for Admin (incl. OrganisationAdmin / CentreAdmin)
      if (group.label === 'Admin') {
        return isAdminRole(userRole)
      }
      // Show "Learner" group only for Learner role
      if (group.label === 'Learner') {
        return userRole === 'Learner'
      }
      // Show "Trainer" group only for Trainer role
      if (group.label === 'Trainer') {
        return userRole === 'Trainer'
      }
      // Show "IQA" group only for IQA role
      if (group.label === 'IQA') {
        return userRole === 'IQA'
      }
      // Show "Employer" group only for Employer role
      if (group.label === 'Employer') {
        return userRole === 'Employer'
      }

      // Show "EQA" group only for EQA role
      if (group.label === 'EQA') {
        return userRole === 'EQA'
      }
      // Show "Account Manager" group only for Account Manager role
      if (group.label === 'Account Manager') {
        return userRole === 'AccountManager'
      }
      // Show "Master Admin" group only for Master Admin role
      if (group.label === 'Master Admin') {
        return userRole === 'MasterAdmin'
      }
      // Show "Phoenix Team" group only for PhoenixTeam role
      if (group.label === 'Phoenix Team') {
        return userRole === 'PhoenixTeam'
      }
      // For other groups, show based on role access
      return true
    })

    const translateSidebarItem = (item: SidebarItem): SidebarItem => ({
      ...item,
      title: translateItemTitle(item.title),
      items: item.items?.map((subItem) => ({
        ...subItem,
        title: translateItemTitle(subItem.title),
      })),
    })

    return filteredGroups
      .map((group) => {
        const items = filterItems(group.items).map(translateSidebarItem)
        return {
          ...group,
          label: translateGroupLabel(group.label),
          items,
        }
      })
      .filter((group) => group.items.length > 0)
  }, [userRole, effectiveUserRole, isMasterAdminUser, tSidebar])

  return (
    <Sidebar {...props}>
      <SidebarHeader className={isMobile ? 'gap-1 p-1.5' : undefined}>
        <div className="flex min-w-0 items-center gap-1">
          <SidebarMenu className="min-w-0 flex-1">
            <SidebarMenuItem>
              <SidebarMenuButton size='lg' asChild>
                  <span className="logo-wrapper">
                <Link href='/dashboard' onClick={() => isMobile && setOpenMobile(false)}>
                    <Image
                      src="/logo-text.png"
                      alt="Locker"
                      width={100}
                      height={100}
                      className="h-14 w-auto"
                    />
                </Link>
                  </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          {isMobile ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              aria-label="Close sidebar"
              onClick={() => setOpenMobile(false)}
            >
              <X className="size-5" />
            </Button>
          ) : null}
        </div>
      </SidebarHeader>
      <SidebarContent>
        {filteredNavGroups.map((group) => (
          <NavMain key={group.label} label={group.label} items={group.items} />
        ))}
      </SidebarContent>
      <SidebarFooter className={isMobile ? 'p-1.5' : undefined}>
        {/* <SidebarNotification /> */}
        {(user || learner) && <NavUser />}
      </SidebarFooter>
    </Sidebar>
  )
}
