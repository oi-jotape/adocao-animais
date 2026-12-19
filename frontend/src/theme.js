import { createTheme } from '@mui/material/styles';

const DISPLAY_FONT = "'Newsreader', Georgia, serif";
const BODY_FONT = "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif";

export const paletteTokens = {
  canvas: '#FAF6F0',
  surface: '#FFFFFF',
  surfaceWarm: '#F3ECE2',
  surfaceTint: '#EFE6DA',
  ink: '#231C17',
  inkMuted: '#5D5146',
  border: '#E5DBD0',
  borderStrong: '#D3C5B5',
  terracotta: '#C95B3C',
  terracottaDark: '#A6462B',
  terracottaSoft: '#F9EAE5',
  forest: '#2E6F5E',
  forestDark: '#235749',
  forestSoft: '#E4F1ED',
  amber: '#9E6112',
  amberSoft: '#FBF1DF',
  ruby: '#B33939',
  rubySoft: '#FCEAEA',
  slate: '#59514A',
  slateSoft: '#EDE7E0',
};

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: paletteTokens.terracotta,
      dark: paletteTokens.terracottaDark,
      light: '#DF7F63',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: paletteTokens.forest,
      dark: paletteTokens.forestDark,
      light: '#4C8E7C',
      contrastText: '#FFFFFF',
    },
    success: {
      main: paletteTokens.forest,
      light: paletteTokens.forestSoft,
      dark: paletteTokens.forestDark,
    },
    warning: {
      main: paletteTokens.amber,
      light: paletteTokens.amberSoft,
    },
    error: {
      main: paletteTokens.ruby,
      light: paletteTokens.rubySoft,
    },
    background: {
      default: paletteTokens.canvas,
      paper: paletteTokens.surface,
    },
    text: {
      primary: paletteTokens.ink,
      secondary: paletteTokens.inkMuted,
    },
    divider: paletteTokens.border,
  },
  shape: {
    borderRadius: 4,
  },
  typography: {
    fontFamily: BODY_FONT,
    h1: {
      fontFamily: DISPLAY_FONT,
      fontWeight: 600,
      letterSpacing: '-0.03em',
      lineHeight: 1.08,
    },
    h2: {
      fontFamily: DISPLAY_FONT,
      fontWeight: 600,
      letterSpacing: '-0.025em',
      lineHeight: 1.15,
    },
    h3: {
      fontFamily: DISPLAY_FONT,
      fontWeight: 600,
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
    },
    h4: {
      fontFamily: DISPLAY_FONT,
      fontWeight: 600,
      letterSpacing: '-0.015em',
      lineHeight: 1.25,
    },
    h5: {
      fontFamily: DISPLAY_FONT,
      fontWeight: 600,
      lineHeight: 1.3,
    },
    h6: {
      fontFamily: BODY_FONT,
      fontWeight: 700,
      lineHeight: 1.35,
    },
    subtitle1: {
      fontWeight: 600,
      lineHeight: 1.45,
    },
    body1: {
      lineHeight: 1.65,
    },
    body2: {
      lineHeight: 1.55,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '0.005em',
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: paletteTokens.canvas,
          color: paletteTokens.ink,
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 20,
          paddingBlock: 9,
          transition: 'background-color 180ms ease, border-color 180ms ease, transform 150ms ease',
          '&:active': {
            transform: 'scale(0.985)',
          },
        },
        sizeLarge: {
          paddingInline: 26,
          paddingBlock: 12,
          fontSize: '0.975rem',
        },
        sizeSmall: {
          paddingInline: 14,
          paddingBlock: 6,
        },
        outlined: {
          borderColor: paletteTokens.borderStrong,
          '&:hover': {
            borderColor: paletteTokens.terracotta,
            backgroundColor: 'rgba(201, 91, 60, 0.05)',
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
        outlined: {
          borderColor: paletteTokens.border,
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          border: `1px solid ${paletteTokens.border}`,
          borderRadius: 18,
          backgroundColor: paletteTokens.surface,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: paletteTokens.surface,
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: paletteTokens.borderStrong,
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#B5A490',
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderWidth: 2,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 999,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '0.95rem',
          minHeight: 46,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          border: `1px solid ${paletteTokens.border}`,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 20,
          border: `1px solid ${paletteTokens.border}`,
          boxShadow: '0 24px 60px rgba(35, 28, 23, 0.16)',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 700,
          color: paletteTokens.inkMuted,
          backgroundColor: paletteTokens.surfaceWarm,
          borderBottom: `1px solid ${paletteTokens.border}`,
        },
        body: {
          borderBottom: `1px solid ${paletteTokens.border}`,
        },
      },
    },
  },
});
