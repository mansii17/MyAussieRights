import type { Metadata } from "next";
import RoadmapForm from "@/components/roadmap-form";

export const metadata: Metadata = {
  title: "PR roadmap | MyAussieRights",
  description: "Estimate your Australian skilled visa points under the current test and the new test from 1 July 2027.",
};

export default function RoadmapPage() {
  return <RoadmapForm />;
}
