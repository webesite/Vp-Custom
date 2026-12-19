import type { ComponentType } from "react";
import type { SectionData } from "@/lib/theme/types";
import Hero from "./home/Hero";
import TrustBar from "./home/TrustBar";
import ShopByCategory from "./home/ShopByCategory";
import BestSellers from "./home/BestSellers";
import FlashDeals from "./home/FlashDeals";
import FlavorTeaser from "./home/FlavorTeaser";
import Features from "./home/Features";
import HowItWorks from "./home/HowItWorks";
import Accessories from "./home/Accessories";
import AppIntegration from "./home/AppIntegration";
import Faq from "./home/Faq";
import AuthorisedDealer from "./home/AuthorisedDealer";
import Juul360Viewer from "./home/Juul360Viewer";
import HappyClients from "./home/HappyClients";
import BlogSection from "./home/BlogSection";
import FloatingSocials from "./home/FloatingSocials";
import ProductTabs from "./home/ProductTabs";
import ShopByNeed from "./home/ShopByNeed";
import BannerHero from "./home/BannerHero";
import FeatureTiles from "./home/FeatureTiles";
import WelcomeIntro from "./home/WelcomeIntro";
import BrandCards from "./home/BrandCards";
import CategoryCards from "./home/CategoryCards";
import CompleteKit from "./home/CompleteKit";
import PromoBanners from "./home/PromoBanners";
import ShopByCity from "./home/ShopByCity";
import SeoGuide from "./home/SeoGuide";
import RichContent from "./home/RichContent";
import BrandStrip from "./home/BrandStrip";
import ShopCollection from "./collection/ShopCollection";
import { Juul1CollectionGrid, Juul2CollectionGrid } from "./collection/CollectionGrid";
import Juul1Info from "./collection/Juul1Info";
import Juul1Flavors from "./collection/Juul1Flavors";
import Juul1Comparison from "./collection/Juul1Comparison";
import Juul1Packaging from "./collection/Juul1Packaging";
import Juul1Authenticity from "./collection/Juul1Authenticity";
import CollectionReviews from "./collection/CollectionReviews";
import ShopGuide from "./collection/ShopGuide";
import ProductMain from "./product/ProductMain";
import ProductFeatures from "./product/ProductFeatures";
import ProductDescription from "./product/ProductDescription";
import ProductSpecs from "./product/ProductSpecs";
import Juul2ProductFlavors from "./product/Juul2ProductFlavors";
import ProductRecommendations from "./product/ProductRecommendations";
import ProductReviews from "./product/ProductReviews";
import CartSection from "./cart/CartSection";
import AboutUs from "./page/AboutUs";
import AboutProfile from "./page/AboutProfile";
import ContactUs from "./page/ContactUs";
import Wishlist from "./page/Wishlist";
import WholesaleHero from "./page/WholesaleHero";
import WholesaleCatalog from "./page/WholesaleCatalog";
import WholesaleForm from "./page/WholesaleForm";
import { WholesaleBenefits, WholesaleCompliance, WholesaleProcess, WholesaleFaq } from "./page/WholesaleBlocks";
import PageMain from "./page/PageMain";
import HtmlSitemapSection from "./page/HtmlSitemap";
import BlogMain from "./blog/BlogMain";
import ArticleMain from "./blog/ArticleMain";
import ArticleRelatedProducts from "./blog/ArticleRelatedProducts";

/** Page resources available to a section (Liquid's `collection`, `product`, `paginate`). */
export type PageContext = {
  collection?: import("@/lib/data/collection").CollectionPage;
  product?: import("@/lib/data/product").ProductPage;
  /** Requested `?page=` number. */
  page?: number;
  /** Current URL path (for pagination links). */
  path?: string;
  /** Liquid `page` (page templates). */
  storePage?: import("@/lib/data/content").StorePage;
  /** Liquid `blog` (blog + article templates). */
  blog?: import("@/lib/data/content").StoreBlog;
  /** Liquid `article` (article template). */
  article?: import("@/lib/data/content").StoreArticle;
  /** Liquid `cart` (cart template). */
  cart?: import("@/lib/data/cart").Cart | null;
};

export type SectionProps = { section: SectionData; template: string; ctx?: PageContext };

/** section `type` (sections/<type>.liquid) → React component */
export const SECTIONS: Record<string, ComponentType<SectionProps>> = {
  hero: Hero,
  "trust-bar": TrustBar,
  "shop-by-category": ShopByCategory,
  "best-sellers": BestSellers,
  "flash-deals": FlashDeals,
  "flavor-teaser": FlavorTeaser,
  features: Features,
  "how-it-works": HowItWorks,
  accessories: Accessories,
  "app-integration": AppIntegration,
  faq: Faq,
  "seo-guide": SeoGuide,
  "rich-content": RichContent,
  "brand-strip": BrandStrip,
  "authorised-dealer": AuthorisedDealer,
  "juul-360-viewer": Juul360Viewer,
  "happy-clients": HappyClients,
  "blog-section": BlogSection,
  "floating-socials": FloatingSocials,
  "product-tabs": ProductTabs,
  "shop-by-need": ShopByNeed,
  "banner-hero": BannerHero,
  "feature-tiles": FeatureTiles,
  "welcome-intro": WelcomeIntro,
  "brand-cards": BrandCards,
  "category-cards": CategoryCards,
  "complete-kit": CompleteKit,
  "promo-banners": PromoBanners,
  "shop-by-city": ShopByCity,
  collection: ShopCollection,
  "juul1-collection-grid": Juul1CollectionGrid,
  "juul2-collection-grid": Juul2CollectionGrid,
  "juul1-info": Juul1Info,
  "juul1-flavors": Juul1Flavors,
  "juul1-comparison": Juul1Comparison,
  "juul1-packaging": Juul1Packaging,
  "juul1-authenticity": Juul1Authenticity,
  "collection-reviews": CollectionReviews,
  "shop-guide": ShopGuide,
  "juul1-product-main": ProductMain,
  "juul1-product-features": ProductFeatures,
  "juul1-product-description": ProductDescription,
  "juul1-product-specs": ProductSpecs,
  "juul2-product-flavors": Juul2ProductFlavors,
  "juul1-product-recommendations": ProductRecommendations,
  "juul1-product-reviews": ProductReviews,
  cart: CartSection,
  page: PageMain,
  "html-sitemap": HtmlSitemapSection,
  blog: BlogMain,
  article: ArticleMain,
  "article-related-products": ArticleRelatedProducts,
  "about-us": AboutUs,
  "about-profile": AboutProfile,
  "contact-us": ContactUs,
  wishlist: Wishlist,
  "wholesale-hero": WholesaleHero,
  "wholesale-benefits": WholesaleBenefits,
  "wholesale-catalog": WholesaleCatalog,
  "wholesale-compliance": WholesaleCompliance,
  "wholesale-form": WholesaleForm,
  "wholesale-process": WholesaleProcess,
  "wholesale-faq": WholesaleFaq,
};
