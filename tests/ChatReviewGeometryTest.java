package com.xiaoai.phone;
public final class ChatReviewGeometryTest {
    public static void main(String[] args) {
        check("other",.15,.40); check("owner",.60,.85);
        check("unknown",.12,.88); check("unknown",.42,.58);
        check("owner",.35,.88); check("other",.12,.65);
        check("unknown",.02,.98); check("unknown",-.1,.6);
    }
    private static void check(String expected,double left,double right){
        String actual=ChatReviewGeometry.speaker(left,right);
        if(!expected.equals(actual))throw new AssertionError(expected+" != "+actual+" at "+left+","+right);
    }
}
