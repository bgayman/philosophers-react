import { node, group, path, rect, circle } from './svg.mjs'

function ramp(id, y1, y2, colors) {
  return node(
    'linearGradient',
    { id, x1: 0, x2: 0, y1, y2, gradientUnits: 'userSpaceOnUse' },
    colors.map(([offset, color]) => node('stop', { offset, 'stop-color': color })),
  )
}
export function air() {
  return [
    ramp('sky', 0, 147, [
      [0, '#34255f'],
      [0.4, '#665ca7'],
      [0.6, '#ae91c9'],
      [0.74, '#ffb8ca'],
      [0.83, '#ffdda7'],
      [0.87, '#fff3bc'],
      [1, '#ffcea9'],
    ]),
    ramp('divide', 90, 174, [
      [0, '#bc90bc'],
      [1, '#ecc2c9'],
    ]),
    ramp('granite', 60, 179, [
      [0, '#594d8b'],
      [0.64, '#7976af'],
      [1, '#aaa0c8'],
    ]),
    ramp('ridge', 116, 194, [
      [0, '#463c75'],
      [1, '#66699b'],
    ]),
    node(
      'radialGradient',
      { id: 'sunrise' },
      node('stop', { offset: 0, 'stop-color': '#fff4a8', 'stop-opacity': 0.75 }),
      node('stop', { offset: 0.55, 'stop-color': '#ffc698', 'stop-opacity': 0.28 }),
      node('stop', { offset: 1, 'stop-color': '#ff9e95', 'stop-opacity': 0 }),
    ),
  ]
}
function dawn() {
  return group(
    'dawn',
    rect(0, 0, 440, 200, 'url(#sky)'),
    ...[
      [99, 47, 1.25],
      [145, 35, 1.05],
      [230, 31, 1.15],
      [252, 53, 0.9],
      [182, 54, 0.73],
      [284, 26, 0.7],
      [78, 69, 0.85],
      [177, 16, 0.72],
      [316, 63, 0.65],
    ].map(([x, y, r]) => circle([x, y], r, '#d5caef')),
    // Slivers of high cloud lit from below, broken where the light comes through.
    path(
      'M44 73 Q87 60 109 64 L136 68 L157 69 Q122 73 106 72Z M203 62 L235 57 L256 58 L266 61 L312 62Z',
      '#9981bc',
    ),
    path('M56 75 L98 70 L116 72 L157 69 L125 74Z M227 64 L266 61 L287 62 L312 62 L292 65Z', '#e4a8c9'),
    path('M164 90 L187 87 L206 87 L226 89 L248 91 L203 92Z M275 80 L338 72 L371 77 L384 81Z', '#efadcb'),
    node('ellipse', { cx: 170, cy: 133, rx: 126, ry: 64, fill: 'url(#sunrise)' }),
    path('M124 103 L150 99 L176 101 L196 103Z M227 111 L260 106 L293 108 L299 110Z', '#ffd0c9'),
    path('M126 124 Q179 119 242 123 L193 125Z', '#ffe2b8'),
  )
}
function distant() {
  return group(
    'far-peaks',
    path(
      'M0 152 L64 118 L105 124 L125 101 L135 108 L143 108 L166 128 L173 124 L177 124 L193 111 L198 112 L225 90 L243 107 L256 98 L266 104 L287 95 L326 113 L337 104 L372 126 L413 84 L440 95 V192 H0Z',
      'url(#divide)',
    ),
    path(
      'M125 101 L135 108 H143 L166 128 L141 114 L139 122 L133 112Z M177 124 L193 111 L198 112 L225 90 L204 118 L202 114 L184 127Z M236 117 L256 98 L249 116 L247 111Z M273 107 L287 95 L278 109Z',
      '#ffe1c3',
    ),
    path(
      'M0 145 L42 122 L57 130 L65 120 L87 126 L109 117 L136 139 L151 128 L168 135 L197 124 L211 128 L226 113 L248 132 L268 129 L286 117 L300 127 L330 124 L354 135 L393 116 L442 129 V188 H0Z',
      '#a687b8',
    ),
    path(
      'M183 134 L197 124 L211 128 L226 113 L222 120 L237 125 L216 124 L203 137 L197 129Z M134 141 L151 128 L163 133 L149 132 Z',
      '#f6c0c9',
    ),
  )
}
function northFace() {
  return group(
    'north-face',
    path(
      'M-6 161 L31 102 L53 117 L70 98 L77 98 L93 78 L106 68 L113 73 L120 89 L134 96 L138 106 L153 120 L167 126 L198 157 L211 179 H-6Z',
      'url(#granite)',
    ),
    path('M25 140 L53 117 L72 98 L77 98 L93 78 L106 68 L94 98 L90 113 L83 119 L63 158 Z', '#585187'),
    path(
      'M43 144 L65 120 L62 132 L83 113 L75 132 L68 145Z M94 107 L92 126 L80 145 L96 138 L110 117 L105 146 L121 126 L114 93Z',
      '#746ea6',
    ),
    path(
      'M106 68 L113 73 L120 89 L134 96 L138 106 L153 120 L167 126 L193 153 L157 138 L131 123 L123 113 L122 121 L112 104 L104 98Z',
      '#b18fb3',
    ),
    // Pink alpenglow on the sunward side of the snow, cooler here in shadow.
    path(
      'M67 104 L70 98 L77 98 L93 78 L106 68 L101 83 L95 86 L89 98 L88 92 L80 103 L76 102 L63 116 Z M71 123 L85 103 L80 116 L84 115 L64 138Z',
      '#b4b7e0',
    ),
    path(
      'M106 68 L113 73 L120 89 L134 96 L138 106 L153 120 L141 114 L130 102 L128 105 L118 97 L111 83 L111 95 L104 90 L101 98 L96 100 L104 80Z',
      '#ffd2c6',
    ),
    path(
      'M106 68 L113 73 L120 89 L132 95 L119 91 L108 76 L102 80Z M132 101 L137 107 L147 114 L140 112Z',
      '#ffe7c7',
    ),
    path(
      'M96 100 L101 97 L98 110 L102 109 L99 117 L89 126Z M109 96 L121 122 L115 115 L111 128 L108 116Z M126 110 L139 125 L156 132 L163 142 L135 129Z',
      '#dbaec4',
    ),
    path(
      'M121 98 L124 101 L124 107 L130 113 L136 124 L128 116Z M99 104 L91 119 L92 112Z M138 117 L146 123 L153 131 L145 127Z',
      '#f5bdc3',
    ),
    path('M32 102 L50 114 L53 117 L39 113 L42 122 L27 116Z', '#b0a3d3'),
  )
}
function eastPeak() {
  return group(
    'east-peak',
    path(
      'M148 165 L188 131 L198 129 L214 115 L220 114 L232 96 L238 94 L251 80 L264 95 L270 98 L279 110 L296 120 L319 160 L321 188 H148Z',
      'url(#granite)',
    ),
    path(
      'M221 139 L251 80 L264 95 L270 98 L291 133 L256 111 L260 135 L255 132 L245 116 L241 119Z',
      '#554e88',
    ),
    path(
      'M184 135 L214 115 L220 114 L232 96 L238 94 L251 80 L244 95 L234 108 L234 113 L227 115 L211 135 L216 122 L207 126Z',
      '#e4bacf',
    ),
    path(
      'M205 124 L214 115 L220 114 L232 96 L238 94 L251 80 L232 104 L229 113 L227 111 L220 120 L216 119Z',
      '#ffddbf',
    ),
    path(
      'M251 80 L264 95 L270 98 L277 107 L262 101 L260 106 L254 94 L251 98Z M229 131 L244 105 L240 119Z',
      '#aba4d0',
    ),
    path(
      'M246 95 L251 88 L250 102 L246 106 L238 123 L242 111Z M232 115 L227 124 L225 123 L213 134Z',
      '#d7add1',
    ),
    path('M354 162 L380 114 L401 102 L418 87 L440 116 V170Z', '#8174ad'),
  )
}
function foothills() {
  return group(
    'foothills',
    path(
      'M0 139 L44 127 L51 125 L71 132 L88 129 L131 142 L149 145 L181 138 L198 139 L229 127 L235 128 L261 119 L307 129 L332 131 L354 107 L425 146 L448 133 V220 H0Z',
      '#6a659b',
    ),
    path(
      'M73 139 L117 141 L137 145 L169 146 L182 149 L132 152Z M134 154 L182 146 L220 144 L283 131 L246 151Z',
      '#a59ac8',
    ),
    path(
      'M-5 106 L31 120 L49 134 L65 137 L83 147 L105 152 L118 165 L145 161 L194 159 L235 141 L252 139 L272 126 L309 140 L339 138 L372 128 L402 136 L427 123 L449 138 V257 H-5Z',
      'url(#ridge)',
    ),
    path(
      'M0 111 L31 120 L49 134 L65 137 L83 147 L56 141 L48 147 L28 130 L12 126Z M182 164 L217 147 L235 141 L214 153Z',
      '#7775af',
    ),
    path('M0 134 L20 132 L52 147 L90 157 L103 180 L16 179Z M375 167 L440 136 V242 L388 260Z', '#413764'),
  )
}
export function mountains() {
  return group(
    'mountains',
    dawn(),
    distant(),
    northFace(),
    eastPeak(),
    path('M115 144 L131 141 L144 140 L154 137 L187 136 L207 130 L236 128 L205 139 L160 148Z', '#ecc7d8', {
      opacity: 0.5,
    }),
    foothills(),
    path(
      'M105 145 L118 147 L145 147 L167 149 L203 144 L173 151 L126 150Z M10 132 L25 133 L42 140 L34 139Z',
      '#b8abd2',
      { opacity: 0.65 },
    ),
  )
}
