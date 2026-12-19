#!/usr/bin/env node
import {main} from '../kid_mv/kit/kids_qa.mjs';
main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1});
