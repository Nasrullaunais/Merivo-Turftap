import type { Money, PriceRule } from "@turftap/contract/client";
import { dayMinuteOf } from "@turftap/contract";
import { formatMoney, LoadingButton } from "@turftap/ui";
import { AlertDialog, Button } from "@heroui/react";
import { Tag, Trash2 } from "lucide-react";

import { CardCell, CardGrid } from "../../components/CardGrid";
import { useGlide } from "../../components/useGlide";
import { IconAction } from "../../components/IconAction";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/prices";
import type { Highlight } from "./PriceMap";
import { describeRule, inWeekOrder, priceShade } from "./priceMap";
import { useDeletePriceRule } from "./useChangePriceRules";

const CARD_MIN = "13.5rem";

type Props = {
  rules: PriceRule[];
  defaultPrice: Money;
  amounts: number[];
  canDelete: boolean;
  highlight?: Highlight;
  onHighlight: (highlight?: Highlight) => void;
  /** A rule's stretch was pressed on the week: its card flashes. */
  pointed?: { rule: number; at: number };
};

/** VEN-05: each Price Rule as a card in its price's shade, lighting its hours on the map above. */
export function PriceRuleCards({ rules, defaultPrice, amounts, canDelete, ...props }: Props) {
  const deleteRule = useDeletePriceRule();
  const shown = usePresence(inWeekOrder(rules), (rule) => rule.id);
  const glide = useGlide<HTMLDivElement>();
  return (
    <div ref={glide}>
      <CardGrid label={m.rulesTitle} min={CARD_MIN}>
        {shown.map((present, index) => {
          const rule = present.item;
          const lit =
            !!props.highlight && "rule" in props.highlight && props.highlight.rule === rule.id;
          const difference = rule.price.amount - defaultPrice.amount;
          const light = () => props.onHighlight({ rule: rule.id });
          const dark = () => props.onHighlight(undefined);
          return (
            <CardCell key={present.key} glide={present.key} present={present} index={index}>
              <article
                onPointerEnter={light}
                onPointerLeave={dark}
                onFocus={light}
                onBlur={dark}
                className={`group relative grid w-full gap-3 rounded-2xl tt-card p-3.5 ${lit ? "border-[color-mix(in_oklab,var(--tt-hue-money)_45%,transparent)]! shadow-[var(--tt-shadow-raised)]! -translate-y-0.5" : ""}`}
              >
                {props.pointed?.rule === rule.id && (
                  <span
                    key={props.pointed.at}
                    ref={(flash) =>
                      flash?.scrollIntoView?.({ behavior: "smooth", block: "nearest" })
                    }
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-2xl tt-flash tt-hue-money"
                  />
                )}
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-xl transition-[background-color,scale,rotate] duration-(--tt-dur-2) group-hover:scale-105 group-hover:-rotate-3"
                    style={priceShade(rule.price.amount, amounts)}
                  >
                    <Tag size={19} />
                  </span>
                  <div className="grid min-w-0 flex-1">
                    <h3 className="sr-only">{describeRule(rule)}</h3>
                    <span className="text-lg leading-tight font-semibold tracking-tight tabular-nums">
                      {formatMoney(rule.price)}
                    </span>
                    {difference !== 0 && (
                      <span className="text-xs font-medium text-[color-mix(in_oklab,var(--tt-hue-money)_75%,black)] tabular-nums">
                        <span aria-hidden>{m.difference(difference)}</span>
                        <span className="sr-only">{m.differenceFor(difference)}</span>
                      </span>
                    )}
                  </div>
                  {canDelete && (
                    <span className="-me-1.5 -mt-1">
                      <DeleteRule
                        rule={rule}
                        isPending={
                          deleteRule.isPending && deleteRule.variables?.path.id === rule.id
                        }
                        onDelete={() => deleteRule.mutateAsync({ path: { id: rule.id } })}
                      />
                    </span>
                  )}
                </div>
                <div aria-hidden className="grid gap-2 border-t border-[var(--tt-line)] pt-3">
                  <WeekLetters days={rule.weekdays} />
                  <span className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold tabular-nums">
                      {m.hours(rule.startTime, rule.endTime)}
                    </span>
                    <span className="text-xs text-muted tabular-nums">
                      {m.length(dayMinuteOf(rule.endTime, "end") - dayMinuteOf(rule.startTime))}
                    </span>
                  </span>
                </div>
              </article>
            </CardCell>
          );
        })}
      </CardGrid>
    </div>
  );
}

/** Monday to Sunday as seven letters; the rule's days are filled in. */
export function WeekLetters({ days }: { days: number[] }) {
  return (
    <span className="flex gap-0.5 tt-hue-money">
      {m.weekdays.map((name, index) => {
        const on = days.includes(index + 1);
        return (
          <span
            key={name}
            className={`grid size-6 place-items-center rounded-md text-[0.7rem] font-semibold transition-colors duration-(--tt-dur-2) ${on ? "bg-[var(--tt-hue)] text-white" : "bg-[var(--tt-field)] text-muted"}`}
          >
            {name.charAt(0)}
          </span>
        );
      })}
    </span>
  );
}

type DeleteProps = { rule: PriceRule; isPending: boolean; onDelete: () => Promise<unknown> };

/** A deleted rule changes what customers pay at once and can't be brought back, so it asks first. */
function DeleteRule({ rule, isPending, onDelete }: DeleteProps) {
  const name = describeRule(rule);
  return (
    <AlertDialog>
      <IconAction
        danger
        icon={Trash2}
        label={m.deleteRuleFor(name)}
        hint={m.deleteRule}
        isPending={isPending}
      />
      <AlertDialog.Backdrop>
        <AlertDialog.Container>
          <AlertDialog.Dialog>
            <AlertDialog.Header>
              <AlertDialog.Icon status="danger" />
              <AlertDialog.Heading>{m.deleteTitle(name)}</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>{m.deleteHint(formatMoney(rule.price))}</AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                {m.keep}
              </Button>
              <LoadingButton slot="close" variant="danger" onPress={onDelete}>
                {m.deleteRule}
              </LoadingButton>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
