"use client";

import type { IconProp } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { cva } from "class-variance-authority";
import Link from "next/link";
import type { ReactNode, Ref } from "react";

import { cn } from "@/lib/utils";

/** Ref của các ô nhập có `validate()` — dùng cho prop `validateInput`. */
export interface ValidatableRef {
  validate: (isClick?: boolean) => string | false | boolean;
}
export interface ValidateInputRef {
  current: ValidatableRef | null;
}

export interface BaseButtonProps {
  children?: ReactNode;
  className?: string;
  /** Nút tròn chỉ có icon. */
  icon?: IconProp;
  leftIcon?: IconProp;
  rightIcon?: IconProp;
  iconColor?: string;
  /** Link nội bộ (next/link). */
  to?: string;
  /** Link ngoài (<a>). */
  href?: string;
  disable?: boolean;
  userselect?: boolean;
  variant?: "primary" | "outline" | "white" | "danger" | "link";
  size?: "small" | "large";
  /** Validate các ô nhập trước; chỉ gọi onClick khi tất cả hợp lệ. */
  validateInput?: ValidateInputRef[];
  /** Nhận event (cần khi Button nằm trong Tooltip/Popover trigger của Radix). */
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  ref?: Ref<HTMLButtonElement | HTMLAnchorElement>;
}

type ButtonProps = BaseButtonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "onClick" | "href">;

// `app-btn` là marker để giữ quy tắc cũ ".wraper + .wraper { margin-left: 14px }".
const buttonVariants = cva(
  "app-btn flex h-9 cursor-pointer items-center rounded-lg border-none bg-transparent px-4 py-1.5 text-text select-none hover:brightness-90 [.app-btn+&]:ml-3.5",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white hover:bg-primary",
        outline: "border border-solid border-primary text-primary",
        white: "hover:text-primary hover:shadow-app",
        danger: "bg-[red] text-white",
        link: "transition-[color,text-decoration] duration-300 hover:text-[#0056b3] hover:underline",
      },
      size: {
        small: "h-[1.875rem] px-4 py-1.5",
        large: "h-10 px-5 py-2",
      },
      iconSingle: {
        true: "ml-0 h-9 w-9 justify-center rounded-full p-0 hover:bg-disable [.app-btn+&]:ml-0",
      },
      disable: { true: "pointer-events-none" },
      userselect: { true: "select-auto" },
    },
    compoundVariants: [
      { variant: "primary", disable: true, className: "bg-disable" },
      { variant: "danger", disable: true, className: "bg-disable" },
    ],
  },
);

function Content({
  icon,
  iconColor,
  leftIcon,
  rightIcon,
  children,
}: Pick<
  BaseButtonProps,
  "icon" | "iconColor" | "leftIcon" | "rightIcon" | "children"
>) {
  if (icon) return <FontAwesomeIcon icon={icon} color={iconColor} />;
  return (
    <>
      {leftIcon && (
        <div className="btn-icon min-w-5 text-center [.btn-title+&]:ml-2">
          <FontAwesomeIcon icon={leftIcon} />
        </div>
      )}
      <span className="btn-title [.btn-icon+&]:ml-2">{children}</span>
      {rightIcon && (
        <div className="btn-icon min-w-5 text-center [.btn-title+&]:ml-2">
          <FontAwesomeIcon icon={rightIcon} />
        </div>
      )}
    </>
  );
}

export default function Button({
  validateInput,
  leftIcon,
  rightIcon,
  className,
  onClick,
  to,
  href,
  icon,
  iconColor,
  disable,
  userselect,
  variant,
  size,
  children,
  ref,
  ...rest
}: ButtonProps) {
  const classes = cn(
    buttonVariants({
      variant,
      size,
      iconSingle: !!icon,
      disable: !!disable,
      userselect: !!userselect,
    }),
    className,
  );

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (validateInput) {
      const errors = validateInput.map((input) =>
        input?.current?.validate(true),
      );
      // Giữ đúng logic cũ: chỉ chặn khi có ô trả về chuỗi lỗi.
      if (!errors.every((e) => typeof e !== "string")) return;
    }
    onClick?.(event);
  };

  const content = (
    <Content
      icon={icon}
      iconColor={iconColor}
      leftIcon={leftIcon}
      rightIcon={rightIcon}
    >
      {children}
    </Content>
  );

  if (to) {
    return (
      <Link
        ref={ref as Ref<HTMLAnchorElement>}
        href={to}
        onClick={handleClick}
        className={classes}
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a
        ref={ref as Ref<HTMLAnchorElement>}
        href={href}
        onClick={handleClick}
        className={classes}
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      ref={ref as Ref<HTMLButtonElement>}
      onClick={handleClick}
      className={classes}
      {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {content}
    </button>
  );
}
