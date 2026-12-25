import Form from "next/form";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { USER_SEARCH_HINT } from "../utils";

export interface UserSearchFormProps {
  /** Page the search reloads, e.g. "/payments". */
  action: string;
  defaultValue?: string;
  label?: string;
  /** Query parameters the search keeps, e.g. `{ queue: "driver-kyc" }`. */
  keep?: Readonly<Record<string, string>>;
}

/**
 * Search box for test accounts. Submits as a GET to the page itself (`?q=`), so the result is
 * rendered on the server and the URL can be shared within the team.
 */
export function UserSearchForm({
  action,
  defaultValue,
  label = "Procurar conta",
  keep = {},
}: Readonly<UserSearchFormProps>) {
  return (
    <Form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      {Object.entries(keep).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Input
        name="q"
        type="search"
        label={label}
        placeholder="923 456 789, nome@exemplo.ao ou ID"
        defaultValue={defaultValue}
        aria-describedby="user-search-hint"
        autoComplete="off"
        wrapperClassName="sm:max-w-md"
      />
      <Button
        fullWidth={false}
        type="submit"
        size="md"
        leftIcon={<Search className="size-4" aria-hidden />}
      >
        Procurar
      </Button>
      <p id="user-search-hint" className="sr-only">
        {USER_SEARCH_HINT}
      </p>
    </Form>
  );
}
