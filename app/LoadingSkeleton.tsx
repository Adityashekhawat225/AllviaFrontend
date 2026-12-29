type SkeletonProps = { className?: string };

function Skeleton({ className = '' }: SkeletonProps) {
  return <span className={`premiumSkeleton ${className}`.trim()} aria-hidden="true" />;
}

function ServiceSkeletonCard() {
  return <article className="premiumSkeletonServiceCard">
    <Skeleton className="premiumSkeletonServiceImage" />
    <div className="premiumSkeletonServiceCopy">
      <Skeleton className="premiumSkeletonLine premiumSkeletonLineShort" />
      <Skeleton className="premiumSkeletonLine premiumSkeletonLineTiny" />
    </div>
    <Skeleton className="premiumSkeletonArrow" />
  </article>;
}

export function PremiumPageSkeleton({ compact = false }: { compact?: boolean }) {
  return <div className={`premiumLoadingPage ${compact ? 'premiumLoadingPageCompact' : ''}`} aria-label="Loading services" role="status">
    <header className="premiumLoadingHeader">
      <div className="premiumLoadingBrand"><Skeleton className="premiumSkeletonBrandMark" /><Skeleton className="premiumSkeletonBrandText" /></div>
      <Skeleton className="premiumSkeletonLocation" />
      <Skeleton className="premiumSkeletonSearch" />
      <Skeleton className="premiumSkeletonHeaderAction" />
      <Skeleton className="premiumSkeletonHeaderAction premiumSkeletonHeaderActionSmall" />
    </header>
    <main className="premiumLoadingShell">
      <section className="premiumLoadingHero">
        <div className="premiumLoadingHeroCopy">
          <Skeleton className="premiumSkeletonEyebrow" />
          <Skeleton className="premiumSkeletonHeroTitle" />
          <Skeleton className="premiumSkeletonHeroTitle premiumSkeletonHeroTitleShort" />
          <Skeleton className="premiumSkeletonHeroText" />
          <Skeleton className="premiumSkeletonHeroText premiumSkeletonHeroTextShort" />
          <Skeleton className="premiumSkeletonButton" />
        </div>
        <Skeleton className="premiumSkeletonHeroVisual" />
      </section>
      <section className="premiumLoadingSection">
        <div className="premiumLoadingSectionHeading"><Skeleton className="premiumSkeletonHeading" /><Skeleton className="premiumSkeletonTinyMeta" /></div>
        <div className="premiumLoadingServiceGrid">{Array.from({ length: 8 }, (_, index) => <ServiceSkeletonCard key={index} />)}</div>
      </section>
      <section className="premiumLoadingRail">
        <div className="premiumLoadingSectionHeading"><Skeleton className="premiumSkeletonHeading premiumSkeletonHeadingShort" /><Skeleton className="premiumSkeletonTinyMeta" /></div>
        <div className="premiumLoadingRailCards">{Array.from({ length: 4 }, (_, index) => <article className="premiumSkeletonRailCard" key={index}><Skeleton className="premiumSkeletonRailImage" /><div><Skeleton className="premiumSkeletonLine premiumSkeletonLineMedium" /><Skeleton className="premiumSkeletonLine premiumSkeletonLineTiny" /></div></article>)}</div>
      </section>
    </main>
  </div>;
}

export function AdminPageSkeleton() {
  return <main className="adminLoadingShell" aria-label="Loading admin control centre" role="status">
    <aside className="adminLoadingSidebar">
      <div className="adminLoadingBrand"><Skeleton className="adminSkeletonBrandMark" /><Skeleton className="adminSkeletonBrandLine" /></div>
      <Skeleton className="adminSkeletonWorkspace" />
      <div className="adminSkeletonNavGroup"><Skeleton className="adminSkeletonNavLabel" />{Array.from({ length: 4 }, (_, index) => <Skeleton className={`adminSkeletonNavItem ${index === 0 ? 'active' : ''}`} key={index} />)}</div>
      <div className="adminSkeletonNavGroup"><Skeleton className="adminSkeletonNavLabel" />{Array.from({ length: 5 }, (_, index) => <Skeleton className="adminSkeletonNavItem" key={index} />)}</div>
      <div className="adminSkeletonNavGroup"><Skeleton className="adminSkeletonNavLabel" />{Array.from({ length: 3 }, (_, index) => <Skeleton className="adminSkeletonNavItem" key={index} />)}</div>
    </aside>
    <section className="adminLoadingContent">
      <header className="adminLoadingTopbar"><div><Skeleton className="adminSkeletonKicker" /><Skeleton className="adminSkeletonPageTitle" /></div><div className="adminLoadingTopActions"><Skeleton className="adminSkeletonPill" /><Skeleton className="adminSkeletonSearch" /><Skeleton className="adminSkeletonAction" /></div></header>
      <div className="adminSkeletonIntro"><div><Skeleton className="adminSkeletonKicker" /><Skeleton className="adminSkeletonIntroLine" /></div><Skeleton className="adminSkeletonPill" /></div>
      <div className="adminSkeletonStats">{Array.from({ length: 4 }, (_, index) => <article className="adminSkeletonStat" key={index}><Skeleton className="adminSkeletonKicker" /><Skeleton className="adminSkeletonStatValue" /><Skeleton className="adminSkeletonStatMeta" /></article>)}</div>
      <div className="adminSkeletonDashboardGrid"><section className="adminSkeletonChart"><div><Skeleton className="adminSkeletonKicker" /><Skeleton className="adminSkeletonPanelTitle" /></div><Skeleton className="adminSkeletonChartArea" /></section><section className="adminSkeletonMix"><Skeleton className="adminSkeletonKicker" /><Skeleton className="adminSkeletonPanelTitle" /><Skeleton className="adminSkeletonDonut" />{Array.from({ length: 4 }, (_, index) => <Skeleton className="adminSkeletonLegend" key={index} />)}</section></div>
    </section>
  </main>;
}
