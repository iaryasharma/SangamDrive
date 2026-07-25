"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

export type FaqItem = {
  q: string;
  a: string;
};

type LandingFaqProps = {
  items: readonly FaqItem[];
};

export function LandingFaq({ items }: LandingFaqProps) {
  const baseId = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mt-12 border-t border-border">
      {items.map((item, index) => {
        const open = openIndex === index;
        const panelId = `${baseId}-panel-${index}`;
        const buttonId = `${baseId}-button-${index}`;

        return (
          <div key={item.q} className="border-b border-border">
            <h3 className="m-0">
              <button
                type="button"
                id={buttonId}
                aria-expanded={open}
                aria-controls={panelId}
                className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-text-primary sm:py-6"
                onClick={() => setOpenIndex(open ? null : index)}
              >
                <span className="text-[16px] leading-[1.4] font-semibold text-text-primary sm:text-[17px]">
                  {item.q}
                </span>
                <ChevronDown
                  className={`size-5 shrink-0 text-text-muted transition-transform duration-200 ${
                    open ? "rotate-180" : ""
                  }`}
                  aria-hidden
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!open}
              className={open ? "pb-5 sm:pb-6" : undefined}
            >
              {open ? (
                <p className="max-w-3xl pr-8 text-[15px] leading-[1.6] text-text-secondary sm:text-[16px]">
                  {item.a}
                </p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
