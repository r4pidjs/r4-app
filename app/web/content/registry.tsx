import type { ComponentType } from "react";

import {
  ApiApp,
  ApiAssets,
  ApiHub,
  ApiRenderer,
  ApiRpc,
} from "./api.js";
import { DocsHub, GettingStarted, RoutingGuide, CliReference } from "./docs.js";
import {
  FeatureAssets,
  FeatureCaching,
  FeatureDelivery,
  FeatureIslands,
  FeatureRpc,
  FeatureSsr,
  FeaturesHub,
} from "./features.js";
import {
  ArchitecturePage,
  BenchmarksPage,
  PhilosophyPage,
  WhyPage,
} from "./learn.js";
import {
  AboutPage,
  ComparePage,
  FaqPage,
  RoadmapPage,
} from "./marketing.js";
import {
  MigrateHub,
  MigrateNext,
  MigrateReactRouter,
  MigrateTanStack,
  MigrateVite,
} from "./migrate.js";

export const CONTENT_COMPONENTS: Record<string, ComponentType> = {
  "/features": FeaturesHub,
  "/features/ssr": FeatureSsr,
  "/features/islands": FeatureIslands,
  "/features/caching": FeatureCaching,
  "/features/rpc": FeatureRpc,
  "/features/assets": FeatureAssets,
  "/features/delivery": FeatureDelivery,
  "/docs": DocsHub,
  "/docs/getting-started": GettingStarted,
  "/docs/routing": RoutingGuide,
  "/docs/cli": CliReference,
  "/docs/api": ApiHub,
  "/docs/api/app": ApiApp,
  "/docs/api/rpc": ApiRpc,
  "/docs/api/renderer": ApiRenderer,
  "/docs/api/assets": ApiAssets,
  "/migrate": MigrateHub,
  "/migrate/nextjs": MigrateNext,
  "/migrate/react-router": MigrateReactRouter,
  "/migrate/tanstack-start": MigrateTanStack,
  "/migrate/vite-react": MigrateVite,
  "/why": WhyPage,
  "/philosophy": PhilosophyPage,
  "/architecture": ArchitecturePage,
  "/benchmarks": BenchmarksPage,
  "/compare": ComparePage,
  "/faq": FaqPage,
  "/roadmap": RoadmapPage,
  "/about": AboutPage,
};
