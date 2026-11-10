import type { IconProp } from "@fortawesome/fontawesome-svg-core";

import Button from "@/components/Button";
import { cn } from "@/lib/utils";

export interface MenuItem {
  title: string;
  icon?: IconProp;
  spacer?: boolean;
  active?: boolean;
  event?: {
    to?: string;
    href?: string;
    onClick?: () => void;
  };
}

interface NavListProps {
  menus: MenuItem[];
  classNameButton?: string;
}

export default function NavList({ menus, classNameButton }: NavListProps) {
  return (
    <div className="w-full bg-surface">
      {menus?.map((item, index) => (
        <Button
          key={index}
          {...item.event}
          leftIcon={item.icon}
          className={cn(
            "m-0 flex w-full rounded-none text-current [.app-btn+&]:ml-0",
            item.spacer && "border-b border-solid border-disable",
            item.active && "bg-theme",
            classNameButton,
          )}
        >
          {item.title}
        </Button>
      ))}
    </div>
  );
}
