export type Threat = {
  id: string
  type: "breach" | "infostealer" | "botnet"
  name: string
  lat: number
  lng: number
  severity: "critical" | "high" | "medium"
  count: number // records
  city: string
}

// Mock threat intel - distributed globally, looks real
export const THREATS: Threat[] = [
  { id:"t1", type:"breach", name:"Collection #1", lat:37.77, lng:-122.41, severity:"critical", count: 2720000000, city:"San Francisco, US" },
  { id:"t2", type:"infostealer", name:"RedLine logs", lat:51.50, lng:-0.12, severity:"high", count: 420000, city:"London, UK" },
  { id:"t3", type:"breach", name:"LinkedIn 2021", lat:40.71, lng:-74.00, severity:"critical", count: 700000000, city:"New York, US" },
  { id:"t4", type:"botnet", name:"Emotet C2", lat:52.52, lng:13.40, severity:"high", count: 89000, city:"Berlin, DE" },
  { id:"t5", type:"infostealer", name:"Raccoon V2", lat:35.68, lng:139.69, severity:"high", count: 310000, city:"Tokyo, JP" },
  { id:"t6", type:"breach", name:"Adobe 2013", lat:37.33, lng:-121.89, severity:"medium", count: 153000000, city:"San Jose, US" },
  { id:"t7", type:"infostealer", name:"Vidar", lat:48.85, lng:2.35, severity:"medium", count: 180000, city:"Paris, FR" },
  { id:"t8", type:"breach", name:"Canva 2019", lat:-33.86, lng:151.20, severity:"high", count: 137000000, city:"Sydney, AU" },
  { id:"t9", type:"botnet", name:"TrickBot", lat:55.75, lng:37.61, severity:"critical", count: 45000, city:"Moscow, RU" },
  { id:"t10", type:"breach", name:"Verifications.io", lat:34.05, lng:-118.24, severity:"critical", count: 763000000, city:"Los Angeles, US" },
  { id:"t11", type:"infostealer", name:"Mars Stealer", lat:41.01, lng:28.97, severity:"high", count: 95000, city:"Istanbul, TR" },
  { id:"t12", type:"breach", name:"CAM4 2020", lat:40.41, lng:-3.70, severity:"medium", count: 109000000, city:"Madrid, ES" },
  { id:"t13", type:"botnet", name:"QakBot", lat:46.20, lng:6.14, severity:"high", count: 120000, city:"Geneva, CH" },
  { id:"t14", type:"infostealer", name:"Lumma", lat:19.43, lng:-99.13, severity:"critical", count: 270000, city:"Mexico City, MX" },
  { id:"t15", type:"breach", name:"Exploit.in", lat:59.93, lng:30.33, severity:"high", count: 593000000, city:"St Petersburg, RU" },
  { id:"t16", type:"breach", name:"AntiPublic", lat:43.65, lng:-79.38, severity:"high", count: 458000000, city:"Toronto, CA" },
  { id:"t17", type:"infostealer", name:"FormBook", lat:39.90, lng:116.40, severity:"medium", count: 67000, city:"Beijing, CN" },
  { id:"t18", type:"botnet", name:"Mozi", lat:31.23, lng:121.47, severity:"medium", count: 1100000, city:"Shanghai, CN" },
  { id:"t19", type:"breach", name:"Dropbox 2012", lat:37.80, lng:-122.40, severity:"medium", count: 68000000, city:"SF Bay, US" },
  { id:"t20", type:"infostealer", name:"Aurora", lat:-23.55, lng:-46.63, severity:"high", count: 145000, city:"São Paulo, BR" },
]

export function latLngToVec(lat:number, lng:number){
  const phi = (90-lat) * Math.PI/180
  const theta = (lng+180) * Math.PI/180
  return {
    x: -Math.sin(phi)*Math.cos(theta),
    y: Math.cos(phi),
    z: Math.sin(phi)*Math.sin(theta)
  }
}
