import type {
  CatalogService,
  SeoCategory,
  SeoCity,
  SeoFaq,
  SeoLocality,
  SeoService,
  SeoServiceLocality,
  SeoStore,
} from "../lib/seo";
import { absoluteUrl, formatPrice, minPlanPrice } from "../lib/seo";
import SeoBookingCta from "./SeoBookingCta";

type Breadcrumb = { name: string; href: string };
type ServiceCardData = { meta: SeoService; catalog?: CatalogService };
type SeoLandingProps = {
  store: SeoStore;
  pageType: "city" | "category" | "service" | "locality" | "service-locality";
  city: SeoCity;
  category?: SeoCategory;
  service?: ServiceCardData;
  serviceLocality?: SeoServiceLocality;
  locality?: SeoLocality;
  services: ServiceCardData[];
  categories: SeoCategory[];
  localities: SeoLocality[];
  breadcrumbs: Breadcrumb[];
};

function servicePath(city: string, service: SeoService, localitySlug?: string) {
  return localitySlug ? `/${city}/${localitySlug}/${service.slug}` : `/${city}/${service.slug}`;
}
const serviceImageOverrides: Record<string, string> = {
  "womens-salon": "/services/optimized/seo/womens-salon-premium.webp",
  "mens-salon": "/services/optimized/seo/mens-salon-premium.webp",
  "home-cleaning": "/services/optimized/seo/home-cleaning.webp",
  "ac-repair": "/services/optimized/seo/ac-care-hero.webp",
  refrigerator: "/services/optimized/seo/appliance-care-black-uniform.webp",
  microwave: "/services/optimized/seo/appliance-service-sheet-v2.webp",
  "washing-machine": "/services/optimized/seo/washing-machine-hero.webp",
  geyser: "/services/optimized/seo/geyser-care-hero.webp",
  "water-purifier": "/services/optimized/seo/appliance-service-sheet-v2.webp",
  "kitchen-chimney": "/services/optimized/seo/appliance-service-sheet-v2.webp",
  "painting-waterproofing": "/services/optimized/seo/painting.webp",
  "hire-driver": "/services/optimized/seo/driver-hire-rajasthani.webp",
  "car-pooling": "/services/optimized/seo/car-pooling-jaipur.webp",
};

const applianceSheetPositions: Record<string, string> = {
  microwave: "66.666% 0%",
  "water-purifier": "100% 0%",
  "kitchen-chimney": "33.333% 100%",
};

function imageFor(service?: CatalogService) {
  if (service?.id && serviceImageOverrides[service.id]) return serviceImageOverrides[service.id];
  const source = service?.image || "/services/optimized/appliance-service-sheet-v2.webp";
  const optimized = source.replace(/\.(jpg|png)$/i, ".webp");
  if (optimized.includes("/services/optimized/seo/")) return optimized;
  return optimized.replace("/services/optimized/", "/services/optimized/seo/");
}
function imagePositionFor(service?: CatalogService) {
  if (!service?.id) return "center";
  const positions: Record<string, string> = {
    "womens-salon": "center 18%",
    "mens-salon": "center 18%",
    "home-cleaning": "center 42%",
    "ac-repair": "center",
    refrigerator: "center 48%",
    microwave: "center",
    "washing-machine": "center 42%",
    geyser: "right center",
    "water-purifier": "center",
    "kitchen-chimney": "center",
    "painting-waterproofing": "center 38%",
    "hire-driver": "center 28%",
    "car-pooling": "center 22%",
  };
  return positions[service.id] || "center";
}
function imageFitFor(service?: CatalogService) {
  return service?.id === "refrigerator" ? "fill" : "cover";
}
function applianceSheetPositionFor(service?: CatalogService) {
  return service?.id ? applianceSheetPositions[service.id] : undefined;
}
function safeJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function Breadcrumbs({ items }: { items: Breadcrumb[] }) {
  return (
    <nav className="seoBreadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      {items.map((item, index) => (
        <span key={item.href}>
          <i>›</i>
          {index === items.length - 1 ? (
            <strong>{item.name}</strong>
          ) : (
            <a href={item.href}>{item.name}</a>
          )}
        </span>
      ))}
    </nav>
  );
}

function ServiceCard({
  city,
  service,
  localitySlug,
}: {
  city: string;
  service: ServiceCardData;
  localitySlug?: string;
}) {
  const sheetPosition = applianceSheetPositionFor(service.catalog);
  return (
    <a href={servicePath(city, service.meta, localitySlug)} className="seoServiceCard">
      <span className="seoServiceImage">
        {sheetPosition ? (
          <span
            className="seoServiceImageAsset"
            aria-hidden="true"
            style={{ backgroundImage: `url(${imageFor(service.catalog)})`, backgroundPosition: sheetPosition }}
          />
        ) : (
          <img
            src={imageFor(service.catalog)}
            alt={`${service.meta.h1} service`}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            sizes="(max-width: 700px) 44vw, 220px"
          />
        )}
      </span>
      <span className="seoServiceCardBody">
        <small>{service.catalog?.category || "Services"}</small>
        <b>{service.catalog?.name || service.meta.h1}</b>
        <span>{formatPrice(minPlanPrice(service.catalog))}</span>
        <em>
          Explore options <i>→</i>
        </em>
      </span>
    </a>
  );
}

function Faqs({ items }: { items: SeoFaq[] }) {
  if (!items.length) return null;
  return (
    <section className="seoSection seoFaqSection">
      <div className="seoSectionHeading">
        <span>HELPFUL ANSWERS</span>
        <h2>Frequently asked questions</h2>
      </div>
      <div className="seoFaqGrid">
        {items.map((item) => (
          <details key={item.question}>
            <summary>
              {item.question}
              <b>+</b>
            </summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function ServicePlans({ service }: { service: CatalogService }) {
  const subServices = service.subServices.filter((sub) => sub.active);
  return (
    <section className="seoSection" id="plans">
      <div className="seoSectionHeading">
        <span>ACTIVE OPTIONS</span>
        <h2>Choose the right plan</h2>
        <p>
          Review the child service and plan inclusions before sending your
          booking request.
        </p>
      </div>
      <div className="seoPlanGroups">
        {subServices.map((sub) => (
          <div className="seoPlanGroup" key={sub.id}>
            <div>
              <h3>{sub.name}</h3>
              <p>{sub.description}</p>
            </div>
            <div className="seoPlanRows">
              {sub.children
                .filter((child) => child.active)
                .map((child) => (
                  <div className="seoChildBlock" key={child.id}>
                    <b>{child.name}</b>
                    <span>{child.description}</span>
                    {child.plans
                      .filter((plan) => plan.active)
                      .map((plan) => (
                        <div className="seoPlanRow" key={plan.id}>
                          <span>
                            <strong>{plan.name}</strong>
                            <small>
                              {plan.duration} ·{" "}
                              {plan.includes.slice(0, 2).join(" · ")}
                            </small>
                          </span>
                          <span className="seoPlanPriceAction">
                            <b>Rs {plan.price.toLocaleString("en-IN")}</b>
                            <SeoBookingCta
                              serviceId={service.id}
                              serviceName={service.name}
                              subServiceId={sub.id}
                              subServiceName={sub.name}
                              childServiceId={child.id}
                              childServiceName={child.name}
                              planId={plan.id}
                              planName={plan.name}
                              price={plan.price}
                              duration={plan.duration}
                            />
                          </span>
                        </div>
                      ))}
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function StructuredData({
  store,
  city,
  service,
  serviceLocality,
  locality,
  breadcrumbs,
  faqs,
  listedServices,
}: {
  store: SeoStore;
  city: SeoCity;
  service?: ServiceCardData;
  serviceLocality?: SeoServiceLocality;
  locality?: SeoLocality;
  breadcrumbs: Breadcrumb[];
  faqs: SeoFaq[];
  listedServices?: ServiceCardData[];
}) {
  const defaultPagePath=`/${city.citySlug}${locality ? `/${locality.slug}` : ""}${service ? `/${service.meta.slug}` : ""}`;
  const pageUrl = absoluteUrl(store,serviceLocality?.canonical||defaultPagePath);
  const localityCovered=!locality||locality.coverageStatus==='verified';
  const graph: unknown[] = [
    {
      "@type": "Organization",
      "@id": `${absoluteUrl(store, "/")}#organization`,
      name: store.config.brandName,
      url: absoluteUrl(store, "/"),
      ...(store.config.logoUrl
        ? { logo: absoluteUrl(store, store.config.logoUrl) }
        : {}),
      sameAs: store.config.socialProfiles,
    },
    {
      "@type": "WebSite",
      "@id": `${absoluteUrl(store, "/")}#website`,
      url: absoluteUrl(store, "/"),
      name: store.config.websiteName,
      description: store.config.defaultDescription,
      publisher: { "@id": `${absoluteUrl(store, "/")}#organization` },
      inLanguage: "en-IN",
    },
    {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: serviceLocality?.title || service?.meta.title || locality?.title || city.title,
      description:
        serviceLocality?.metaDescription ||
        service?.meta.metaDescription ||
        locality?.metaDescription ||
        city.metaDescription,
      isPartOf: { "@id": `${absoluteUrl(store, "/")}#website` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: absoluteUrl(store, item.href),
      })),
    },
  ];
  if (listedServices?.length)
    graph.push({
      "@type": "ItemList",
      "@id": `${pageUrl}#services`,
      name: `${city.cityName} services`,
      itemListElement: listedServices.slice(0, 20).map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.catalog?.name || item.meta.h1,
        url: absoluteUrl(store, servicePath(city.citySlug, item.meta, locality?.slug)),
      })),
    });
  if (service?.catalog&&localityCovered)
    graph.push({
      "@type": "Service",
      "@id": `${pageUrl}#service`,
      name: service.catalog.name,
      serviceType: service.catalog.category,
      description: service.meta.intro,
      areaServed: { "@type": "City", name: city.cityName },
      provider: { "@id": `${absoluteUrl(store, "/")}#organization` },
      ...(service.catalog.subServices.length ? {
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: `${service.catalog.name} plans`,
          itemListElement: service.catalog.subServices.filter(sub => sub.active).flatMap(sub => sub.children.filter(child => child.active).flatMap(child => child.plans.filter(plan => plan.active).map(plan => ({
            "@type": "Offer",
            name: `${child.name} - ${plan.name}`,
            price: plan.price,
            priceCurrency: "INR",
            url: pageUrl,
            availability: "https://schema.org/InStock",
          })))),
        },
      } : {}),
    });
  if (service&&localityCovered) graph.push({
    "@type": "ItemList",
    "@id": `${pageUrl}#plans`,
    name: `${service.catalog?.name || service.meta.h1} plans`,
    itemListElement: service.catalog?.subServices.filter(sub => sub.active).flatMap(sub => sub.children.filter(child => child.active).flatMap(child => child.plans.filter(plan => plan.active).map((plan, index) => ({
      "@type": "ListItem", position: index + 1, name: plan.name, url: pageUrl,
    })))) || [],
  });
  if (faqs.length)
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: safeJson({ "@context": "https://schema.org", "@graph": graph }),
      }}
    />
  );
}

export default function SeoLanding({
  store,
  pageType,
  city,
  category,
  service,
  serviceLocality,
  locality,
  services,
  categories,
  localities,
  breadcrumbs,
}: SeoLandingProps) {
  const title = serviceLocality?.h1 || service?.meta.h1 || locality?.h1 || category?.h1 || city.h1;
  const intro =
    serviceLocality?.intro || service?.meta.intro || locality?.intro || category?.intro || city.intro;
  const configuredFaqs = serviceLocality?.faqs?.length ? serviceLocality.faqs : service?.meta.faqs || [];
  const faqs = configuredFaqs.length ? configuredFaqs : [
    {
      question: `What services are available in ${city.cityName}?`,
      answer: "Available services are loaded from the active service catalog. Open a category or service page to review its current options.",
    },
    {
      question: "Can I change my location?",
      answer: "Yes. Use the location control on the main website to select a city or area manually. Geolocation does not force an SEO URL redirect.",
    },
  ];
  const relatedServices = services
    .filter((item) => item.meta.serviceId !== service?.meta.serviceId)
    .slice(0, 6);
  const localityLinkSlug = locality?.coverageStatus === "verified" ? locality.slug : undefined;
  const visibleLocalities = localities
    .filter((item) => item.citySlug === city.citySlug)
    .slice(0, 8);
  const heroService = service?.catalog || services[0]?.catalog;
  const heroImage = imageFor(heroService);
  const heroSheetPosition = applianceSheetPositionFor(heroService);
  const heroLabel =
    pageType === "city"
      ? `AT-HOME SERVICES · ${city.cityName}`
      : pageType === "category"
        ? `${category?.name || "HOME SERVICES"} · ${city.cityName}`
        : pageType === "service-locality"
          ? `${locality?.name || city.cityName} · AT HOME`
          : pageType === "locality"
            ? `SERVICES NEAR ${locality?.name || city.cityName}`
            : `${service?.catalog?.category || "AT-HOME SERVICE"} · ${city.cityName}`;
  return (
    <main className="seoSiteShell">
      <header className="premiumHeader seoLandingHeader">
        <a href="/" className="premiumBrand" aria-label={`${store.config.brandName} home`}>
          <b>A</b>
          <span>{store.config.brandName}</span>
        </a>
        <a className="addressButton seoLandingAddress" href={`/${city.citySlug}`} aria-label={`View services in ${city.cityName}`}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>
          <span><small>Serving near you</small><strong>{city.cityName} · Rajasthan</strong></span>
          <i>⌄</i>
        </a>
        <form className="premiumSearch seoLandingSearch" action="/" method="get">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>
          <input name="q" placeholder="Search services, repairs, beauty..." aria-label="Search services" />
        </form>
        <a className="cartButton seoLandingCart" href="/?openCart=1&from=landing" aria-label="Open cart">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h2l2 11h9l2-8H7" /><circle cx="9" cy="20" r="1.3" /><circle cx="17" cy="20" r="1.3" /></svg>
        </a>
      </header>
      <div className="seoPageWrap">
        <Breadcrumbs items={breadcrumbs} />
        <section className="seoHero">
          <div className="seoHeroCopy">
            <span className="seoKicker">{heroLabel}</span>
            <h1>{title}</h1>
            <p>{intro}</p>
            <div className="seoHeroActions">
              <a href={service?.catalog ? "#plans" : "/"} className="seoPrimaryCta">
                Book a service <i>→</i>
              </a>
              <span
                className={`seoAvailability ${locality?.coverageStatus === "verified" ? "verified" : ""}`}
              >
                <i />
                {locality?.coverageStatus === "verified"
                  ? "Coverage verified"
                  : "Plans shown before confirmation"}
              </span>
            </div>
          </div>
          <div className="seoHeroVisual">
            {heroSheetPosition ? (
              <div
                className="seoHeroSheetImage"
                role="img"
                aria-label={title}
                style={{ backgroundImage: `url(${heroImage})`, backgroundPosition: heroSheetPosition }}
              />
            ) : (
              <img
                src={heroImage}
                alt={title}
                decoding="async"
                fetchPriority="high"
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: imageFitFor(heroService), objectPosition: imagePositionFor(heroService) }}
                loading="eager"
                sizes="(max-width: 800px) 100vw, 42vw"
              />
            )}
            <span>
              <b>{heroService?.name || city.cityName}</b>
              <small>
                {heroService
                  ? formatPrice(minPlanPrice(heroService))
                  : "Explore local options"}
              </small>
            </span>
          </div>
        </section>
        {locality?.coverageStatus === "pending" && (
          <div className="seoNotice">
            <b>Local coverage is being verified</b>
            <span>
              This page is available for setup review. It will remain out of
              search indexes until the operations team confirms service coverage
              for {locality.name}.
            </span>
          </div>
        )}
        {pageType === "city" && (
          <section className="seoSection">
            <div className="seoSectionHeading">
              <span>EXPLORE BY CATEGORY</span>
              <h2>Services organised around your day</h2>
              <p>
                Start with a category, then compare individual service plans
                available in the selected city.
              </p>
            </div>
            <div className="seoCategoryGrid">
              {categories
                .filter((item) => item.published)
                .map((item) => (
                  <a href={`/${city.citySlug}/${item.slug}`} key={item.id}>
                    <span>{item.name}</span>
                    <i>→</i>
                    <small>View services</small>
                  </a>
                ))}
            </div>
          </section>
        )}
        {service?.catalog && <ServicePlans service={service.catalog} />}
        {pageType !== "service" && pageType !== "service-locality" && (
          <section className="seoSection">
            <div className="seoSectionHeading">
              <span>
                {category ? "AVAILABLE SERVICES" : "POPULAR SERVICES"}
              </span>
              <h2>
                {category
                  ? `${category.name} services`
                  : locality
                    ? `Services near ${locality.name}`
                    : "Choose a service to get started"}
              </h2>
              <p>
                Every card is connected to the active catalog and leads to its
                service-specific page.
              </p>
            </div>
            <div className="seoServiceGrid">
              {services.map((item) => (
                <ServiceCard
                  city={city.citySlug}
                  service={item}
                  localitySlug={localityLinkSlug}
                  key={item.meta.id}
                />
              ))}
            </div>
          </section>
        )}
        {service && relatedServices.length > 0 && (
          <section className="seoSection">
            <div className="seoSectionHeading">
              <span>RELATED SERVICES</span>
              <h2>You may also need</h2>
            </div>
            <div className="seoServiceGrid compact">
              {relatedServices.map((item) => (
                <ServiceCard
                  city={city.citySlug}
                  service={item}
                  localitySlug={localityLinkSlug}
                  key={item.meta.id}
                />
              ))}
            </div>
          </section>
        )}
        {(pageType === "city" || pageType === "locality") &&
          visibleLocalities.length > 0 && (
            <section className="seoSection">
              <div className="seoSectionHeading">
                <span>JAIPUR AREAS</span>
                <h2>Explore service areas</h2>
                <p>
                  Locality pages are published only when the operations team
                  marks the coverage as verified.
                </p>
              </div>
              <div className="seoLocalityGrid">
                {visibleLocalities.map((item) => (
                  <a href={`/${city.citySlug}/${item.slug}`} key={item.id}>
                    <b>{item.name}</b>
                    <span>
                      {item.coverageStatus === "verified"
                        ? "Available services"
                        : "Coverage review pending"}
                    </span>
                    <i>→</i>
                  </a>
                ))}
              </div>
            </section>
          )}
        <section className="seoSection seoProcess">
          <div className="seoSectionHeading">
            <span>HOW IT WORKS</span>
            <h2>A clear path from search to booking</h2>
          </div>
          <div className="seoProcessGrid">
            <article>
              <b>01</b>
              <h3>Select an option</h3>
              <p>Compare the sub-service, child service and plan details.</p>
            </article>
            <article>
              <b>02</b>
              <h3>Share your details</h3>
              <p>
                Enter your name and correct phone number so the team can reach
                you.
              </p>
            </article>
            <article>
              <b>03</b>
              <h3>Confirm after review</h3>
              <p>Your request and selected price are recorded for follow-up.</p>
            </article>
          </div>
        </section>
        <Faqs items={faqs} />
        <footer className="seoFooter">
          <span>{store.config.brandName}</span>
          <p>{store.config.brandDescription}</p>
          <div>
            <a href="/privacy">Privacy policy</a>
            <a href="/">Home</a>
          </div>
        </footer>
      </div>
      <StructuredData
        store={store}
        city={city}
        service={service}
        serviceLocality={serviceLocality}
        locality={locality}
        breadcrumbs={breadcrumbs}
        faqs={faqs}
        listedServices={pageType === "service" || pageType === "service-locality" ? relatedServices : services}
      />
    </main>
  );
}
