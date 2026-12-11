#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#import <NodeMobile/NodeMobile.h>

@interface RingController : UIViewController <WKUIDelegate>
@end

@implementation RingController {
    WKWebView *_web;
    UILabel *_status;
    NSString *_ready;
}
- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = [UIColor colorWithRed:0.06 green:0.10 blue:0.09 alpha:1];
    _status = [[UILabel alloc] initWithFrame:self.view.bounds];
    _status.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
    _status.textColor = UIColor.whiteColor;
    _status.numberOfLines = 0;
    _status.textAlignment = NSTextAlignmentCenter;
    _status.text = @"正在启动本机拳赛服务…";
    [self.view addSubview:_status];
    NSString *support = NSSearchPathForDirectoriesInDomains(NSApplicationSupportDirectory,NSUserDomainMask,YES).firstObject;
    [NSFileManager.defaultManager createDirectoryAtPath:support withIntermediateDirectories:YES attributes:nil error:nil];
    _ready = [support stringByAppendingPathComponent:@"ring-listening"];
    [[NSFileManager defaultManager] removeItemAtPath:_ready error:nil];
    NSString *script = [NSBundle.mainBundle.resourcePath stringByAppendingPathComponent:@"game/host.cjs"];
    NSString *ready = _ready;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0), ^{
        // Node 的 argv 需要连续、可写、生命周期覆盖服务线程的内存。
        NSArray<NSString *> *args = @[@"node",@"--jitless",script,ready];
        size_t size = 0;
        for (NSString *arg in args) size += strlen(arg.UTF8String)+1;
        char *buffer = calloc(size,1), *cursor = buffer;
        char *argv[5] = {0};
        for (NSUInteger i=0; i<args.count; i++) {
            argv[i] = cursor; strcpy(cursor,args[i].UTF8String); cursor += strlen(cursor)+1;
        }
        node_start((int)args.count,argv);
        free(buffer);
    });
    [self waitForRoom:0];
}
- (void)waitForRoom:(NSUInteger)attempt {
    NSString *result = [NSString stringWithContentsOfFile:_ready encoding:NSUTF8StringEncoding error:nil];
    if (result.integerValue > 0) {
        WKWebViewConfiguration *config = [WKWebViewConfiguration new];
        _web = [[WKWebView alloc] initWithFrame:CGRectZero configuration:config];
        _web.UIDelegate = self;
        _web.translatesAutoresizingMaskIntoConstraints = NO;
        [self.view addSubview:_web];
        UILayoutGuide *safe = self.view.safeAreaLayoutGuide;
        [NSLayoutConstraint activateConstraints:@[
            [_web.topAnchor constraintEqualToAnchor:safe.topAnchor],
            [_web.bottomAnchor constraintEqualToAnchor:safe.bottomAnchor],
            [_web.leadingAnchor constraintEqualToAnchor:safe.leadingAnchor],
            [_web.trailingAnchor constraintEqualToAnchor:safe.trailingAnchor]]];
        [_status removeFromSuperview];
        NSString *url = [NSString stringWithFormat:@"http://127.0.0.1:%ld/event.html",(long)result.integerValue];
        [_web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:url]]];
    } else if (result || attempt >= 300) {
        _status.text = [@"服务启动失败，请重新打开应用。 " stringByAppendingString:result ?: @""];
    } else {
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,100*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self waitForRoom:attempt+1];});
    }
}
- (void)webView:(WKWebView *)webView runJavaScriptConfirmPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(BOOL))completionHandler {
    UIAlertController *dialog = [UIAlertController alertControllerWithTitle:nil message:message preferredStyle:UIAlertControllerStyleAlert];
    [dialog addAction:[UIAlertAction actionWithTitle:@"取消" style:UIAlertActionStyleCancel handler:^(UIAlertAction *action){completionHandler(NO);}]];
    [dialog addAction:[UIAlertAction actionWithTitle:@"确认" style:UIAlertActionStyleDefault handler:^(UIAlertAction *action){completionHandler(YES);}]];
    [self presentViewController:dialog animated:YES completion:nil];
}
@end

@interface RingDelegate : UIResponder <UIApplicationDelegate>
@property(nonatomic,strong) UIWindow *window;
@end
@implementation RingDelegate
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options {
    application.idleTimerDisabled = YES;
    self.window = [[UIWindow alloc] initWithFrame:UIScreen.mainScreen.bounds];
    self.window.rootViewController = [RingController new];
    [self.window makeKeyAndVisible];
    return YES;
}
@end
int main(int argc,char *argv[]) {
    @autoreleasepool { return UIApplicationMain(argc,argv,nil,NSStringFromClass(RingDelegate.class)); }
}
