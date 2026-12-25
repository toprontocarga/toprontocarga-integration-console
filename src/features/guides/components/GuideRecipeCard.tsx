import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { GuideRecipe } from "../types";
import { guideStyles } from "./guides.styles";

export interface GuideRecipeCardProps {
  recipe: GuideRecipe;
}

/** One task as numbered steps; a step that happens in the console links to its page. */
export function GuideRecipeCard({ recipe }: Readonly<GuideRecipeCardProps>) {
  const titleId = `guide-recipe-${recipe.id}`;
  return (
    <Card className={guideStyles.card}>
      <article aria-labelledby={titleId} className="flex flex-col gap-3">
        <header className="flex flex-col gap-1">
          <h3 id={titleId} className={guideStyles.recipeTitle}>
            {recipe.title}
          </h3>
          <p className={guideStyles.recipeWhen}>{recipe.when}</p>
        </header>
        <ol className={guideStyles.steps}>
          {recipe.steps.map((step) => (
            <li key={step.text} className={guideStyles.step}>
              {step.text}
              {step.link && (
                <Link href={step.link.href} className={guideStyles.stepLink}>
                  {step.link.label}
                  <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
              )}
            </li>
          ))}
        </ol>
      </article>
    </Card>
  );
}
