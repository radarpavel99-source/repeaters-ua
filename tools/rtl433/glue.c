// Обгортка rtl_433 для WebAssembly: шматок IQ (cu8) -> рядки JSON.
#include <stdlib.h>
#include <string.h>
#include <stdio.h>
#include "baseband.h"
#include "pulse_detect.h"
#include "pulse_detect_fsk.h"
#include "pulse_slicer.h"
#include "r_device.h"
#include "rtl_433_devices.h"
#include "data.h"
#include "list.h"
#include "bitbuffer.h"
#define DECL(name) extern r_device const name;
DEVICES
#undef DECL
#define DECL(name) &name,
static r_device const *const all[] = {DEVICES};
#undef DECL
#define N (sizeof(all) / sizeof(*all))
static r_device *devs[N]; static unsigned nd;
static char out[1 << 17]; static size_t on; static pulse_detect_t *pd; static pulse_detect_fsk_t fd[4]; static pulse_data_t op, fp[4]; static uint8_t *iq; static int cap; static int pk;
static void put(r_device *d, data_t *data) { if (on + 6000 < sizeof(out)) { size_t n = data_print_jsons(data, out + on, 5000); on += n; out[on++] = '\n'; out[on] = 0; } data_free(data); }
static void logf_(r_device *d, int l, data_t *data) { data_free(data); }
__attribute__((export_name("init"))) int init(void) {
    baseband_init(); for (unsigned i = 0; i < N; i++) { if (all[i]->disabled || all[i]->modulation == LORA) continue; if (!strncmp(all[i]->name, "LoRa", 4)) continue; r_device *p = all[i]->create_fn ? all[i]->create_fn(NULL) : malloc(sizeof(*p)); if (!p) continue; if (!all[i]->create_fn) *p = *all[i]; p->protocol_num = i + 1; p->output_fn = put; p->log_fn = logf_; p->verbose = 0; devs[nd++] = p; } return nd;
}
__attribute__((export_name("buf"))) uint8_t *buf(int n) { if (n > cap) { free(iq); iq = malloc(n + 1024); cap = n; } return iq; }
__attribute__((export_name("packs"))) int packs(void) { return pk; }
static int run(pulse_data_t *p, int fsk) {
    int ev = 0; for (unsigned pr = 0, nx; !ev && pr < UINT32_MAX; pr = nx) { nx = UINT32_MAX; for (unsigned i = 0; i < nd; i++) { r_device *d = devs[i]; if (d->priority > pr && d->priority < nx) nx = d->priority; if (d->priority != pr || (d->modulation >= FSK_DEMOD_MIN_VAL) != fsk) continue;
        switch (d->modulation) {
        case FSK_PULSE_PCM: case OOK_PULSE_PCM: ev += pulse_slicer_pcm(p, d); break; case OOK_PULSE_PPM: ev += pulse_slicer_ppm(p, d); break; case FSK_PULSE_PWM: case OOK_PULSE_PWM: ev += pulse_slicer_pwm(p, d); break;
        case FSK_PULSE_MANCHESTER_ZEROBIT: case OOK_PULSE_MANCHESTER_ZEROBIT: ev += pulse_slicer_manchester_zerobit(p, d); break; case OOK_PULSE_PIWM_RAW: ev += pulse_slicer_piwm_raw(p, d); break; case OOK_PULSE_PIWM_DC: ev += pulse_slicer_piwm_dc(p, d); break;
        case OOK_PULSE_DMC: ev += pulse_slicer_dmc(p, d); break; case OOK_PULSE_PWM_OSV1: ev += pulse_slicer_osv1(p, d); break; case OOK_PULSE_NRZS: ev += pulse_slicer_nrzs(p, d); break; case OOK_PULSE_RZI: ev += pulse_slicer_rzi(p, d); break; } } }
    return ev;
}
__attribute__((export_name("feed"))) char *feed(int n, int rate) {
    on = 0; out[0] = 0; pk = 0; int s = n / 2; uint16_t *t = malloc(s * 2 + 64); int16_t *am = malloc(s * 2 + 64), *fm = malloc(s * 2 + 64); filter_state_t lf; demodfm_state_t df; memset(&lf, 0, sizeof lf); memset(&df, 0, sizeof df);
    if (pd) pulse_detect_free(pd); pd = pulse_detect_create(); pulse_detect_set_levels(pd, 1, 0, -12.1442f, 9.0f, 0); for (int i = 0; i < 4; i++) pulse_detect_fsk_init(&fd[i]); memset(&op, 0, sizeof op); memset(fp, 0, sizeof fp);
    baseband_low_pass_filter_reset(&lf); baseband_demod_FM_reset(&df); int rej = 0; uint64_t pos = 0; const int C = 65536;
    for (int o = 0; o < s; o += C) {
        int len = s - o < C ? s - o : C; magnitude_est_cu8(iq + 2 * o, t, len); baseband_low_pass_filter(&lf, t, am, len); baseband_demod_FM(&df, iq + 2 * o, fm, len, rate, 0.1f); for (int i = 0; i < 4; i++) fp[i].start_ago += len;
        for (;;) {
            pulse_detect_span_t sp; int e = pulse_detect_package(pd, am, fm, len, rate, pos, &op, &sp); if (e == PULSE_DETECT_START || e == PULSE_DETECT_RESTART || e == PULSE_DETECT_RETRY) rej = 0;
            unsigned rd = 0; for (unsigned d = 0; d < 4; d++) if (pulse_detect_fsk_package(&fd[d], fm, &sp, e, &op, &fp[d], d)) rd |= 1u << d;
            if (rd && !rej) { int ev = 0; for (unsigned d = 0; d < 4; d++) if (rd >> d & 1) pulse_detect_fsk_finalize(&fd[d], &op, &fp[d], d); for (unsigned d = 0; d < 4 && !ev; d++) if (rd >> d & 1) ev += run(&fp[d], 1); pk++; if (!ev && !(rd & 1)) { rej = 1; pulse_detect_retry_fsk(pd); continue; } pulse_detect_skip_package(pd); }
            else if (e == PULSE_DETECT_OOK) { pk++; run(&op, 0); } else if (e == PULSE_DETECT_END) break;
        } pos += len;
    }
    free(t); free(am); free(fm); return out;
}
