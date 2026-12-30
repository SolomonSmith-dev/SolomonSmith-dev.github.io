// PostHog web analytics: pageviews and pageleaves only. Everything else the
// library can collect is turned off here, whatever the project settings say.
import {jsonForScript} from './seo';

export const posthogOptions = {
  defaults: '2025-05-24',
  capture_pageview: true,
  capture_pageleave: true,
  autocapture: false,
  capture_heatmaps: false,
  capture_dead_clicks: false,
  capture_exceptions: false,
  capture_performance: false,
  disable_session_recording: true,
  disable_surveys: true,
  disable_external_dependency_loading: true,
  advanced_disable_flags: true,
  respect_dnt: true,
  persistence: 'localStorage+cookie',
  person_profiles: 'identified_only',
} as const;

// PostHog's own loader (posthog.com/docs/integrate/snippet): it queues calls
// and loads array.js from the assets host without blocking the page.
const LOADER = `!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register opt_in_capturing opt_out_capturing has_opted_out_capturing reset".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);`;

const CLICK_LISTENER =
  `document.addEventListener('click',function(e){` +
  `var el=e.target&&e.target.closest?e.target.closest('a[href]'):null;` +
  `if(!el)return;` +
  `var href=el.getAttribute('href')||'';` +
  `if(/\\.pdf(?:[?#]|$)/i.test(href))posthog.capture('resume-download');` +
  `else if(href.indexOf('mailto:')===0)posthog.capture('email-click');` +
  `});`;

// A Do Not Track browser loads nothing. `respect_dnt` alone stops the events but
// still fetches the library and sets its cookie.
export const posthogScript = (key: string, host: string) =>
  `if (navigator.doNotTrack !== '1') {
${LOADER}
posthog.init(${jsonForScript(key)}, ${jsonForScript({api_host: host, ...posthogOptions})});
${CLICK_LISTENER}
}`;
