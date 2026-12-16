import { useBetaFeature } from './preferences';

const STATIC_FRESNEL_MAP_DATA_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'%3E%3Cdefs%3E%3CradialGradient id='g' cx='50%25' cy='50%25' r='50%25'%3E%3Cstop offset='0%25' stop-color='rgb(128,128,128)'/%3E%3Cstop offset='78%25' stop-color='rgb(128,128,128)'/%3E%3Cstop offset='94%25' stop-color='rgb(176,92,128)'/%3E%3Cstop offset='100%25' stop-color='rgb(220,64,128)'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='128' height='128' fill='url(%23g)'/%3E%3C/svg%3E";

/**
 * 靜態預生成之邊角菲涅爾位移貼圖濾鏡（Tier 3 Beta 漸進增強）。
 * 未開啟 Beta 或裝置引擎不支援時不掛載任何 DOM。
 */
export function FresnelRefractionDefs() {
  const enabled = useBetaFeature('fresnelEdgeRefraction');
  if (!enabled) return null;

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden"
    >
      <defs>
        <filter id="cbs-fresnel-refract" x="0%" y="0%" width="100%" height="100%">
          <feImage
            href={STATIC_FRESNEL_MAP_DATA_URI}
            result="fresnelMap"
            preserveAspectRatio="none"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="fresnelMap"
            scale="6"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
