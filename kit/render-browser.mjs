#!/usr/bin/env node
import {resolveEngine} from './resolve.mjs';
await import(`../${resolveEngine()}/kit/render-browser.mjs`);
