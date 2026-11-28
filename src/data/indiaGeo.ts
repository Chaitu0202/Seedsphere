// Full India agro-ecological GeoJSON polygons & outer national silhouette
// Used for colorful NASA-layered MapLibre GL JS rendering, glowing borders, and point-in-polygon matching.

export interface StateGeoProperties {
  id: string;
  name: string;
  code: string;
  biomeColor: string;
  biomeLabel: string;
}

export interface StateGeoFeature {
  type: 'Feature';
  properties: StateGeoProperties;
  geometry: {
    type: 'Polygon';
    coordinates: number[][][];
  };
}

export interface StateGeoCollection {
  type: 'FeatureCollection';
  features: StateGeoFeature[];
}

export const INDIA_OUTLINE_GEOJSON: StateGeoCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'india-silhouette',
        name: 'India',
        code: 'IN',
        biomeColor: '#56B847',
        biomeLabel: 'Indian Subcontinent',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [77.5, 8.1], [76.2, 9.9], [74.9, 12.6], [73.7, 15.8], [72.7, 20.1],
          [70.5, 20.8], [68.4, 23.6], [69.5, 26.8], [70.5, 28.1], [73.6, 29.9],
          [74.5, 32.3], [73.8, 34.4], [75.8, 36.8], [78.6, 35.6], [79.4, 33.0],
          [78.8, 31.2], [80.9, 29.8], [81.3, 28.0], [83.9, 27.1], [88.0, 27.9],
          [89.8, 26.8], [91.8, 27.6], [94.8, 28.9], [97.2, 28.1], [96.0, 26.7],
          [94.8, 24.4], [93.1, 22.1], [92.3, 23.8], [90.1, 25.4], [88.9, 25.0],
          [88.6, 22.8], [88.1, 21.6], [86.9, 20.2], [84.7, 19.1], [82.2, 16.9],
          [80.2, 14.8], [80.2, 13.4], [79.8, 10.3], [78.9, 9.2], [77.5, 8.1]
        ]],
      },
    },
  ],
};

export const INDIA_STATES_GEOJSON: StateGeoCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'andhra-pradesh',
        name: 'Andhra Pradesh',
        code: 'AP',
        biomeColor: '#56BA46',
        biomeLabel: 'East Coast Delta & Deccan',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [76.8, 14.5], [77.2, 15.8], [78.5, 16.2], [79.8, 16.8], [81.0, 17.3],
          [82.5, 17.8], [84.7, 19.1], [84.4, 18.2], [83.3, 17.6], [82.2, 16.9],
          [81.1, 15.9], [80.2, 14.8], [80.1, 13.5], [78.6, 12.7], [77.0, 13.8], [76.8, 14.5]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'telangana',
        name: 'Telangana',
        code: 'TS',
        biomeColor: '#86C942',
        biomeLabel: 'Deccan Semi-Arid Plateau',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [77.2, 16.0], [77.6, 18.4], [78.6, 19.6], [80.1, 19.3], [81.1, 17.9],
          [80.8, 17.1], [79.8, 16.7], [78.5, 16.1], [77.2, 16.0]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'tamil-nadu',
        name: 'Tamil Nadu',
        code: 'TN',
        biomeColor: '#69BF49',
        biomeLabel: 'Cauvery & Southern Coastal Plains',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [76.4, 11.4], [77.4, 12.5], [78.6, 12.7], [80.2, 13.4], [79.9, 11.5],
          [79.8, 10.3], [78.9, 9.2], [78.0, 8.5], [77.5, 8.1], [77.1, 9.5], [76.4, 11.4]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'kerala',
        name: 'Kerala',
        code: 'KL',
        biomeColor: '#259B49',
        biomeLabel: 'Humid Tropical Western Ghats',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [74.9, 12.6], [75.8, 12.0], [76.4, 11.4], [77.1, 9.5], [77.4, 8.2],
          [76.8, 8.5], [76.2, 9.9], [75.7, 11.2], [74.9, 12.6]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'karnataka',
        name: 'Karnataka',
        code: 'KA',
        biomeColor: '#48B34A',
        biomeLabel: 'Malnad & Southern Plateau',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [74.1, 15.6], [75.5, 16.9], [77.3, 18.2], [77.5, 16.1], [76.8, 14.5],
          [77.0, 13.8], [78.4, 12.8], [76.4, 11.5], [75.1, 12.7], [74.4, 14.2], [74.1, 15.6]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'maharashtra',
        name: 'Maharashtra',
        code: 'MH',
        biomeColor: '#97C83E',
        biomeLabel: 'Western Plateau & Konkan Coast',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [72.7, 20.1], [74.2, 21.6], [76.5, 21.3], [78.8, 21.4], [80.7, 21.1],
          [80.2, 19.3], [78.6, 19.6], [77.3, 18.3], [75.5, 16.9], [73.7, 15.8],
          [73.0, 17.5], [72.7, 20.1]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'odisha',
        name: 'Odisha',
        code: 'OD',
        biomeColor: '#37AA4E',
        biomeLabel: 'Eastern Coastal & Tribal Highlands',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [81.4, 18.2], [82.6, 19.5], [83.6, 21.8], [85.8, 22.3], [87.4, 21.6],
          [86.9, 20.2], [85.7, 19.7], [84.7, 19.1], [82.5, 17.8], [81.4, 18.2]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'west-bengal',
        name: 'West Bengal',
        code: 'WB',
        biomeColor: '#2D9E53',
        biomeLabel: 'Lower Gangetic Delta & Sundarbans',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [85.8, 22.3], [86.8, 24.1], [88.0, 26.8], [89.8, 26.6], [88.9, 25.0],
          [88.6, 22.8], [88.1, 21.6], [87.4, 21.6], [85.8, 22.3]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'rajasthan',
        name: 'Rajasthan',
        code: 'RJ',
        biomeColor: '#E0AA3E',
        biomeLabel: 'Thar Arid & Millet Heartland',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [69.5, 26.8], [70.5, 28.1], [73.6, 29.9], [75.2, 29.5], [77.4, 27.5],
          [77.8, 26.2], [76.5, 24.5], [74.4, 23.3], [71.1, 24.6], [69.5, 26.8]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'gujarat',
        name: 'Gujarat',
        code: 'GJ',
        biomeColor: '#C5BD3B',
        biomeLabel: 'Kutch & Saurashtra Dryland Zone',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [68.4, 23.6], [71.1, 24.6], [73.9, 23.8], [74.2, 21.6], [72.7, 20.3],
          [72.2, 21.5], [70.5, 20.8], [69.0, 22.2], [68.4, 23.6]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'madhya-pradesh',
        name: 'Madhya Pradesh',
        code: 'MP',
        biomeColor: '#8BC943',
        biomeLabel: 'Central Plateau & Vindhya Hills',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [74.2, 21.6], [74.4, 23.3], [76.5, 24.5], [78.0, 26.2], [80.8, 24.8],
          [82.6, 24.1], [81.3, 22.1], [80.3, 21.4], [78.8, 21.4], [76.5, 21.3], [74.2, 21.6]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'chhattisgarh',
        name: 'Chhattisgarh',
        code: 'CG',
        biomeColor: '#4CB74C',
        biomeLabel: 'Central Forest & Rice Bowl',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [80.3, 21.4], [81.3, 22.1], [82.8, 23.8], [84.0, 22.5], [83.4, 20.7],
          [82.5, 19.3], [81.4, 18.2], [80.2, 19.3], [80.7, 21.1], [80.3, 21.4]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'uttar-pradesh',
        name: 'Uttar Pradesh',
        code: 'UP',
        biomeColor: '#69C640',
        biomeLabel: 'Upper & Middle Gangetic Plains',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [77.4, 29.8], [79.0, 29.2], [81.3, 28.0], [83.9, 27.1], [84.4, 25.5],
          [82.6, 24.1], [80.8, 24.8], [78.0, 26.2], [77.4, 27.5], [77.4, 29.8]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'bihar',
        name: 'Bihar',
        code: 'BR',
        biomeColor: '#44B54A',
        biomeLabel: 'Middle Gangetic Alluvial Plain',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [83.9, 27.1], [85.8, 26.7], [88.0, 26.4], [87.6, 24.9], [85.8, 24.4],
          [83.9, 24.8], [84.4, 25.5], [83.9, 27.1]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'jharkhand',
        name: 'Jharkhand',
        code: 'JH',
        biomeColor: '#5BBD4B',
        biomeLabel: 'Chota Nagpur Plateau',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [83.4, 24.4], [85.8, 24.4], [87.6, 24.9], [86.8, 23.3], [85.8, 22.3],
          [83.6, 21.8], [83.4, 24.4]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'punjab',
        name: 'Punjab',
        code: 'PB',
        biomeColor: '#7BCE42',
        biomeLabel: 'Trans-Gangetic Irrigated Plains',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [73.9, 30.2], [75.3, 32.3], [76.8, 30.8], [76.2, 29.8], [74.5, 29.9], [73.9, 30.2]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'haryana',
        name: 'Haryana',
        code: 'HR',
        biomeColor: '#98CE42',
        biomeLabel: 'Trans-Gangetic Wheat & Millet Belt',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [74.5, 29.9], [76.2, 29.8], [76.8, 30.8], [77.5, 29.8], [77.4, 27.8],
          [75.8, 28.4], [74.5, 29.9]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'uttarakhand',
        name: 'Uttarakhand',
        code: 'UK',
        biomeColor: '#35A368',
        biomeLabel: 'Western Himalayan Foothills',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [77.5, 31.1], [79.1, 31.4], [80.9, 29.8], [79.6, 28.9], [77.8, 29.8], [77.5, 31.1]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'himachal-pradesh',
        name: 'Himachal Pradesh',
        code: 'HP',
        biomeColor: '#48AF75',
        biomeLabel: 'Western Himalayan Montane Zone',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [75.6, 32.4], [77.4, 33.0], [78.8, 31.4], [77.5, 31.1], [76.8, 30.8], [75.6, 32.4]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'jammu-kashmir-ladakh',
        name: 'Jammu, Kashmir & Ladakh',
        code: 'JK',
        biomeColor: '#67B78D',
        biomeLabel: 'Trans-Himalayan & Alpine Zone',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [73.8, 34.4], [75.8, 36.8], [78.6, 35.6], [79.4, 33.0], [77.4, 33.0],
          [75.3, 32.3], [73.8, 34.4]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'sikkim',
        name: 'Sikkim',
        code: 'SK',
        biomeColor: '#269458',
        biomeLabel: 'Eastern Himalayan Organic Zone',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [88.0, 27.9], [88.9, 27.9], [88.9, 27.0], [88.0, 27.0], [88.0, 27.9]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'assam',
        name: 'Assam',
        code: 'AS',
        biomeColor: '#249E52',
        biomeLabel: 'Brahmaputra Valley Wetland Zone',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [89.8, 26.6], [92.1, 26.9], [95.6, 27.8], [94.8, 26.5], [93.2, 25.8],
          [92.5, 24.6], [90.1, 25.8], [89.8, 26.6]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'arunachal-pradesh',
        name: 'Arunachal Pradesh',
        code: 'AR',
        biomeColor: '#1E8A4E',
        biomeLabel: 'Eastern Himalayan Biodiversity Hotspot',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [91.8, 27.6], [94.8, 28.9], [97.2, 28.1], [95.6, 27.8], [92.1, 26.9], [91.8, 27.6]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'meghalaya',
        name: 'Meghalaya',
        code: 'ML',
        biomeColor: '#2BA85A',
        biomeLabel: 'High-Rainfall Khasi-Jaintia Hills',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [90.1, 25.8], [92.5, 25.6], [92.3, 25.1], [90.1, 25.2], [90.1, 25.8]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'nagaland-manipur-mizoram',
        name: 'Nagaland, Manipur & Mizoram',
        code: 'NE',
        biomeColor: '#2D9B5B',
        biomeLabel: 'Indo-Burma Shifting Hill Agro-Zone',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [93.2, 25.8], [94.8, 26.5], [95.4, 25.0], [94.2, 23.6], [93.1, 22.1],
          [92.5, 24.6], [93.2, 25.8]
        ]],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'tripura',
        name: 'Tripura',
        code: 'TR',
        biomeColor: '#37AD5D',
        biomeLabel: 'Humid Sub-Tropical Hills',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [91.3, 24.3], [92.5, 24.4], [92.3, 23.1], [91.3, 23.3], [91.3, 24.3]
        ]],
      },
    },
  ],
};

export function pointInPolygon(lng: number, lat: number, polygon: number[][][]): boolean {
  const ring = polygon[0];
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function findStateByCoordinates(lng: number, lat: number): StateGeoProperties | null {
  for (const feature of INDIA_STATES_GEOJSON.features) {
    if (pointInPolygon(lng, lat, feature.geometry.coordinates)) {
      return feature.properties;
    }
  }
  return null;
}
