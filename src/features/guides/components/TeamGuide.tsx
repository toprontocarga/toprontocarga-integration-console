import { SectionTitle } from "@/components/ui/Typography";
import type { GuideRecipe, GuideTeam } from "../types";
import { GuideRecipeCard } from "./GuideRecipeCard";
import { guideStyles } from "./guides.styles";

export interface TeamGuideProps {
  team: GuideTeam;
  /** Tasks both teams do, shown after the team's own. */
  commonRecipes: readonly GuideRecipe[];
}

/** The guide of one team: what the console plays for it, its tasks, then the shared ones. */
export function TeamGuide({ team, commonRecipes }: Readonly<TeamGuideProps>) {
  return (
    <div className={guideStyles.team}>
      <section aria-labelledby="guide-team-title" className={guideStyles.recipes}>
        <header className="flex flex-col gap-1">
          <p className={guideStyles.teamApp}>{team.app}</p>
          <h2 id="guide-team-title" className="text-text-base text-lg font-semibold">
            {team.label}
          </h2>
        </header>
        {team.recipes.map((recipe) => (
          <GuideRecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </section>
      <section aria-labelledby="guide-common-title" className={guideStyles.recipes}>
        <SectionTitle id="guide-common-title">Para as duas equipas</SectionTitle>
        {commonRecipes.map((recipe) => (
          <GuideRecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </section>
    </div>
  );
}
