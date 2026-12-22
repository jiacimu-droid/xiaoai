package com.xiaoai.phone;

/** Conservative left/right bubble attribution for standard QQ/WeChat chats.
 * Full-width/centered elements are deliberately not attributed to either person. */
final class ChatReviewGeometry {
    static String speaker(double left,double right){
        if(!Double.isFinite(left)||!Double.isFinite(right)||left<0||right>1||right<=left||right-left>.84)return "unknown";
        double gapLeft=left,gapRight=1-right;
        // A bubble is anchored near one screen edge, with substantially more
        // space on the opposite side. Width alone or text wording is not evidence.
        if(gapRight<=.25&&gapLeft-gapRight>=.09)return "owner";
        if(gapLeft<=.25&&gapRight-gapLeft>=.09)return "other";
        return "unknown";
    }
    private ChatReviewGeometry(){}
}
