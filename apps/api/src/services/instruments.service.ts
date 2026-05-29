import type { Instrument } from "@marketpulse/shared";

const instruments: Instrument[] = [
  {
    id: "inst_reliance",
    symbol: "RELIANCE",
    name: "Reliance Industries",
    type: "equity",
    currency: "INR",
    lastPrice: 2865.4,
    changePercent: 1.24
  },
  {
    id: "inst_tcs",
    symbol: "TCS",
    name: "Tata Consultancy Services",
    type: "equity",
    currency: "INR",
    lastPrice: 3924.1,
    changePercent: -0.42
  },
  {
    id: "inst_btc",
    symbol: "BTC",
    name: "Bitcoin",
    type: "crypto",
    currency: "USD",
    lastPrice: 68240.5,
    changePercent: 2.16
  }
];

export function listInstruments() {
  return instruments;
}
