#include <jni.h>
#include <cstring>
#include <vector>
#include <string>
#include <node.h>

extern "C" JNIEXPORT jint JNICALL Java_game_guobao_ring_RingActivity_launch(
        JNIEnv *env, jclass, jstring script, jstring ready, jstring addresses) {
    std::vector<std::string> args = {"node", "--jitless"};
    for (jstring input : {script, ready, addresses}) {
        const char *text = env->GetStringUTFChars(input, nullptr);
        args.emplace_back(text);
        env->ReleaseStringUTFChars(input, text);
    }
    size_t total = 0;
    for (const auto &arg : args) total += arg.size() + 1;
    std::vector<char> buffer(total);
    std::vector<char*> argv;
    char *cursor = buffer.data();
    for (const auto &arg : args) {
        argv.push_back(cursor);
        memcpy(cursor,arg.c_str(),arg.size()+1);
        cursor += arg.size()+1;
    }
    argv.push_back(nullptr);
    return node::Start(static_cast<int>(args.size()),argv.data());
}
