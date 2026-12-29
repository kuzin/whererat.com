import type { ReactNode, SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };

/** The site's one icon style: 24px grid, 2px rounded strokes, drawn in the text color. */
function strokeIcon(paths: ReactNode) {
  return function Icon({ size = 20, ...props }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        {...props}
      >
        {paths}
      </svg>
    );
  };
}

export const SearchIcon = strokeIcon(<><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>);
export const MenuIcon = strokeIcon(<><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>);
export const CloseIcon = strokeIcon(<><path d="m6 6 12 12" /><path d="M18 6 6 18" /></>);
export const NewsIcon = strokeIcon(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 8h5v4H7z" /><path d="M16 8h1" /><path d="M16 12h1" /><path d="M7 16h10" /></>);
export const SortIcon = strokeIcon(<><path d="M4 6h16" /><path d="M7 12h10" /><path d="M10 18h4" /></>);
export const CodeIcon = strokeIcon(<><path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" /></>);
export const LinkIcon = strokeIcon(<><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>);
export const SparklesIcon = strokeIcon(<><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" /><path d="M19 16v5" /><path d="M16.5 18.5h5" /></>);
export const AccessibilityIcon = strokeIcon(<><circle cx="12" cy="4" r="1.5" /><path d="M5 8.5l7 1.5 7-1.5" /><path d="M12 10v4" /><path d="m8.5 21 3.5-7 3.5 7" /></>);
export const PackageIcon = strokeIcon(<><path d="M21 8 12 3 3 8v8l9 5 9-5V8z" /><path d="m3 8 9 5 9-5" /><path d="M12 13v8" /></>);
export const FilmIcon = strokeIcon(<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M7 3v18" /><path d="M17 3v18" /><path d="M3 12h18" /><path d="M3 7.5h4" /><path d="M3 16.5h4" /><path d="M17 7.5h4" /><path d="M17 16.5h4" /></>);
export const EyeOffIcon = strokeIcon(<><path d="M9.9 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-2.4 3.2" /><path d="M6.3 6.6A16.5 16.5 0 0 0 2.5 12S6 19 12 19a9.8 9.8 0 0 0 5.4-1.6" /><path d="M9.9 9.900a3 3 0 0 0 4.2 4.2" /><path d="m3 3 18 18" /></>);
export const HeartIcon = strokeIcon(<path d="M20.8 5.600a5.5 5.5 0 0 0-7.8 0L12 6.600l-1-1a5.5 5.5 0 1 0-7.8 7.800L12 21l8.8-7.600a5.5 5.5 0 0 0 0-7.800z" />);
export const ImageIcon = strokeIcon(<><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.100a2 2 0 0 0-2.8 0L6 21" /></>);
export const DatabaseIcon = strokeIcon(<><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>);
export const ShieldIcon = strokeIcon(<><path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>);
export const BanIcon = strokeIcon(<><circle cx="12" cy="12" r="9" /><path d="m5.7 5.7 12.6 12.6" /></>);
export const PhoneIcon = strokeIcon(<><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M11 18h2" /></>);
export const GlobeIcon = strokeIcon(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" /></>);
export const ActivityIcon = strokeIcon(<path d="M22 12h-4l-3 8L9 4l-3 8H2" />);
export const MailIcon = strokeIcon(<><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-9 5.700a2 2 0 0 1-2 0L2 7" /></>);
export const WarningIcon = strokeIcon(<><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.900a2 2 0 0 0-3.4 0z" /><path d="M12 9v4" /><path d="M12 17h.01" /></>);
export const CheckCircleIcon = strokeIcon(<><circle cx="12" cy="12" r="9" /><path d="m8.5 12.2 2.5 2.5 4.5-5" /></>);
export const InfoIcon = strokeIcon(<><circle cx="12" cy="12" r="9" /><path d="M12 16v-4" /><path d="M12 8h.01" /></>);
export const PencilIcon = strokeIcon(<><path d="M12 20h9" /><path d="M16.5 3.500a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.500z" /></>);

export const LinkedInIcon = strokeIcon(<><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" /><path d="M2 9h4v12H2z" /><circle cx="4" cy="4" r="2" /></>);
export const XIcon = strokeIcon(<><path d="M4 3h4l12 18h-4L4 3z" /><path d="m4 21 6.7-7.5" /><path d="M20 3l-6.7 7.5" /></>);
export const InstagramIcon = strokeIcon(<><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.500h.01" /></>);
export const DribbbleIcon = strokeIcon(<><circle cx="12" cy="12" r="10" /><path d="M19.1 5C15.4 9.2 9.7 10.7 2.2 10.5" /><path d="M21.9 12.800c-6.6-1.2-12 1-15.8 7.2" /><path d="M8.6 2.800c4.4 6 6.2 11.3 7.2 18.5" /></>);
export const GitHubIcon = strokeIcon(<><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.500c3 0 6-2 6-5.5.1-1.3-.3-2.5-1-3.5.3-1.2.3-2.3 0-3.5 0 0-1 0-3 1.5-2.6-.5-5.4-.5-8 0C6 2 5 2 5 2c-.3 1.2-.3 2.3 0 3.500A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.500a4.8 4.8 0 0 0-1 3.500v4" /><path d="M9 18c-4.5 2-5-2-7-2" /></>);
