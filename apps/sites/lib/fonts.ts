import { Anton, Archivo, Cormorant_Garamond, Fraunces, Inter, Manrope } from "next/font/google";

// next/font needs literal options. preload is off because one route serves every
// theme and each page uses only two of these fonts.

export const fraunces = Fraunces({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-fraunces" });
export const inter = Inter({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-inter" });
export const anton = Anton({ subsets: ["latin"], display: "swap", preload: false, weight: "400", variable: "--font-anton" });
export const archivo = Archivo({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-archivo" });
export const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});
export const manrope = Manrope({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-manrope" });
