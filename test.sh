#!/bin/bash

docker build -t test:test . 

# pr 事件
docker run --rm \
    -e TZ=Asia/Shanghai \
    -e PLUGIN_URLS='https://httpbin.org/post' \
    -e PLUGIN_MESSAGE='SDFASDF\nTEST' \
    -e PLUGIN_TEST='"SFADFSDFSAD"' \
    -e PLUGIN_METHOD='POST' \
    -e PLUGIN_DEBUG="true" \
    -e PLUGIN_CONTENT_TYPE='application/json' \
    -e CNB_REPO_SLUG='cnb/plugins/cnbcool/ai-review' \
    -e CNB_EVENT='pull_request' \
    -e PLUGIN_TEMPLATE='{"message":"Hello from cnb-webhook-node!","repoName":"{{PLUGIN_MESSAGE}}","test":"{{PLUGIN_TEST}}"}' \
    -e CNB_PULL_REQUEST_SHA='3d891c423e29384ecd4f0033c913b625fa1ea841' \
    -e CNB_PULL_REQUEST_TARGET_SHA='2706e5bb912a6c77a22dae2ac170283df189cca3' \
    -v $(pwd):$(pwd) \
    -w $(pwd) \
    test:test
