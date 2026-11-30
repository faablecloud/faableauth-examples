<?php

// The API routes take bearer tokens, not cookies, so any origin may call them.
// This lets every frontend example in the repo call this API.
return [

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => ['*'],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => ['WWW-Authenticate'],

    'max_age' => 0,

    'supports_credentials' => false,

];
