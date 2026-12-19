import { lazy } from 'react'

export const LandingPage = lazy(() =>
  import('@/pages/landing/LandingPage').then((m) => ({ default: m.LandingPage })),
)
export const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
)
export const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)
export const CheckEmailPage = lazy(() =>
  import('@/pages/auth/EmailVerificationPages').then((m) => ({ default: m.CheckEmailPage })),
)
export const VerifyEmailPage = lazy(() =>
  import('@/pages/auth/EmailVerificationPages').then((m) => ({ default: m.VerifyEmailPage })),
)
export const CatalogPage = lazy(() =>
  import('@/pages/catalog/CatalogPage').then((m) => ({ default: m.CatalogPage })),
)
export const CourseDetailPage = lazy(() =>
  import('@/pages/courses/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage })),
)
export const FounderPage = lazy(() =>
  import('@/pages/founders/FounderPage').then((m) => ({ default: m.FounderPage })),
)
export const LessonPlayerPage = lazy(() =>
  import('@/pages/courses/LessonPlayerPage').then((m) => ({ default: m.LessonPlayerPage })),
)
export const StudioCoursesPage = lazy(() =>
  import('@/pages/studio/StudioCoursesPage').then((m) => ({ default: m.StudioCoursesPage })),
)
export const StudioCourseEditPage = lazy(() =>
  import('@/pages/studio/StudioCourseEditPage').then((m) => ({ default: m.StudioCourseEditPage })),
)
export const StudioLessonEditPage = lazy(() =>
  import('@/pages/studio/StudioLessonEditPage').then((m) => ({ default: m.StudioLessonEditPage })),
)
export const StudioEnrollmentsPage = lazy(() =>
  import('@/pages/studio/StudioEnrollmentsPage').then((m) => ({ default: m.StudioEnrollmentsPage })),
)
export const StudioLandingSectionsPage = lazy(() =>
  import('@/pages/studio/StudioLandingSectionsPage').then((m) => ({
    default: m.StudioLandingSectionsPage,
  })),
)
export const StudioLandingSectionEditPage = lazy(() =>
  import('@/pages/studio/StudioLandingSectionEditPage').then((m) => ({
    default: m.StudioLandingSectionEditPage,
  })),
)
export const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
)
export const AdminSubscriptionsPage = lazy(() =>
  import('@/pages/admin/AdminSubscriptionsPage').then((m) => ({ default: m.AdminSubscriptionsPage })),
)
export const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
)
export const AdminFoundersPage = lazy(() =>
  import('@/pages/admin/AdminFoundersPage').then((m) => ({ default: m.AdminFoundersPage })),
)
export const AdminJournalDataPage = lazy(() =>
  import('@/pages/admin/AdminJournalDataPage').then((m) => ({ default: m.AdminJournalDataPage })),
)
export const JournalFinderPage = lazy(() =>
  import('@/pages/research/JournalFinderPage').then((m) => ({ default: m.JournalFinderPage })),
)
export const KzJournalsPage = lazy(() =>
  import('@/pages/research/KzJournalsPage').then((m) => ({ default: m.KzJournalsPage })),
)
export const DataLabPage = lazy(() =>
  import('@/pages/research/DataLabPage').then((m) => ({ default: m.DataLabPage })),
)
export const AdminDataLabPage = lazy(() =>
  import('@/pages/admin/AdminDataLabPage').then((m) => ({ default: m.AdminDataLabPage })),
)
export const AdminPlatformAiPage = lazy(() =>
  import('@/pages/admin/AdminPlatformAiPage').then((m) => ({ default: m.AdminPlatformAiPage })),
)
export const AdminAuthorsPage = lazy(() =>
  import('@/pages/admin/AdminAuthorsPage').then((m) => ({ default: m.AdminAuthorsPage })),
)
export const OfferPage = lazy(() =>
  import('@/pages/offer/OfferPage').then((m) => ({ default: m.OfferPage })),
)
export const ResearchServicesPage = lazy(() =>
  import('@/pages/research/ResearchServicesPage').then((m) => ({ default: m.ResearchServicesPage })),
)
export const ResearchHubPage = lazy(() =>
  import('@/pages/research/ResearchHubPage').then((m) => ({ default: m.ResearchHubPage })),
)
export const ResearchSectionLayout = lazy(() =>
  import('@/pages/research/ResearchSectionLayout').then((m) => ({ default: m.ResearchSectionLayout })),
)
export const TranscriptionPage = lazy(() =>
  import('@/pages/research/TranscriptionPage').then((m) => ({ default: m.TranscriptionPage })),
)
export const ProposalsPage = lazy(() =>
  import('@/pages/research/ProposalsPage').then((m) => ({ default: m.ProposalsPage })),
)
export const SampleSizePage = lazy(() =>
  import('@/pages/research/SampleSizePage').then((m) => ({ default: m.SampleSizePage })),
)
export const ArticleCheckPage = lazy(() =>
  import('@/pages/research/ArticleCheckPage').then((m) => ({ default: m.ArticleCheckPage })),
)
export const AdminResearchRequestsPage = lazy(() =>
  import('@/pages/admin/AdminResearchRequestsPage').then((m) => ({
    default: m.AdminResearchRequestsPage,
  })),
)
export const AdminPaymentsPage = lazy(() =>
  import('@/pages/admin/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage })),
)
export const CheckoutPage = lazy(() =>
  import('@/pages/checkout/CheckoutPage').then((m) => ({ default: m.CheckoutPage })),
)
export const MyRequestsPage = lazy(() =>
  import('@/pages/requests/MyRequestsPage').then((m) => ({ default: m.MyRequestsPage })),
)
export const ProfilePage = lazy(() =>
  import('@/pages/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })),
)
export const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)
export const ForbiddenPage = lazy(() =>
  import('@/pages/ForbiddenPage').then((m) => ({ default: m.ForbiddenPage })),
)
export const DesignSystemPage = lazy(() =>
  import('@/pages/dev/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })),
)
export const StudioImportCoursePage = lazy(() =>
  import('@/pages/studio/StudioImportCoursePage').then((m) => ({ default: m.StudioImportCoursePage })),
)
