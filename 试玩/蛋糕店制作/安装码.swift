import Foundation
import CoreImage
import AppKit

// 用系统 Core Image 编码网址。在四周留白，整倍放大像素，便于相机识别。
let pairs = Array(CommandLine.arguments.dropFirst())
guard pairs.count % 2 == 0 else { exit(2) }
let context = CIContext(options:[.useSoftwareRenderer:true])
for i in stride(from:0,to:pairs.count,by:2) {
    guard let filter = CIFilter(name:"CIQRCodeGenerator") else {exit(3)}
    filter.setValue(Data(pairs[i].utf8),forKey:"inputMessage")
    filter.setValue("Q",forKey:"inputCorrectionLevel")
    guard let raw = filter.outputImage else {exit(4)}
    let padded = raw.extent.insetBy(dx:-4,dy:-4)
    let paper = CIImage(color:CIColor(red:1,green:1,blue:1)).cropped(to:padded)
    let code = raw.composited(over:paper).transformed(by:CGAffineTransform(scaleX:10,y:10))
    guard let cg = context.createCGImage(code,from:code.extent),
          let png = NSBitmapImageRep(cgImage:cg).representation(using:.png,properties:[:]) else {exit(5)}
    try png.write(to:URL(fileURLWithPath:pairs[i+1]),options:.atomic)
}
