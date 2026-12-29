import type { ReactNode } from "react";

/** Plain symbols that take the colour of the text, on a 24 px grid. */
function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
	return (
		<svg
			viewBox="0 0 24 24"
			width={size}
			height={size}
			fill="none"
			stroke="currentColor"
			strokeWidth="1.8"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			className="shrink-0"
		>
			{children}
		</svg>
	);
}

type Props = { size?: number };

export const SearchIcon = ({ size }: Props) => (
	<Icon size={size}>
		<circle cx="11" cy="11" r="6.5" />
		<path d="m16 16 4.5 4.5" />
	</Icon>
);
export const SunIcon = ({ size }: Props) => (
	<Icon size={size}>
		<circle cx="12" cy="12" r="4" />
		<path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
	</Icon>
);
export const MoonIcon = ({ size }: Props) => (
	<Icon size={size}>
		<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
	</Icon>
);
export const MenuIcon = ({ size }: Props) => (
	<Icon size={size}>
		<path d="M4 8h16M4 16h16" />
	</Icon>
);
export const CloseIcon = ({ size }: Props) => (
	<Icon size={size}>
		<path d="m6 6 12 12M18 6 6 18" />
	</Icon>
);
/** Leads to another site. */
export const OutIcon = ({ size = 16 }: Props) => (
	<Icon size={size}>
		<path d="M8 16 17 7M9 7h8v8" />
	</Icon>
);
export const ArrowIcon = ({ size = 18 }: Props) => (
	<Icon size={size}>
		<path d="M5 12h14m-6-6 6 6-6 6" />
	</Icon>
);
export const StarIcon = ({ size = 16 }: Props) => (
	<Icon size={size}>
		<path d="m12 4 2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8L12 4Z" />
	</Icon>
);
export const HeartIcon = ({ size = 18 }: Props) => (
	<Icon size={size}>
		<path d="M12 19.5S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3c0 5.7-8 10.2-8 10.2Z" />
	</Icon>
);
export const SmileIcon = ({ size = 18 }: Props) => (
	<Icon size={size}>
		<circle cx="12" cy="12" r="8" />
		<path d="M8.5 14a4.2 4.2 0 0 0 7 0M9.3 9.7v.1m5.4-.1v.1" />
	</Icon>
);
export const BoltIcon = ({ size = 18 }: Props) => (
	<Icon size={size}>
		<path d="M13 3.5 5.5 13.5H11l-1 7 7.5-10H12l1-7Z" />
	</Icon>
);
export const PauseIcon = ({ size = 18 }: Props) => (
	<Icon size={size}>
		<path d="M9 6v12m6-12v12" />
	</Icon>
);
export const PlayIcon = ({ size = 18 }: Props) => (
	<Icon size={size}>
		<path d="M8 5.5v13L18.5 12 8 5.5Z" />
	</Icon>
);
