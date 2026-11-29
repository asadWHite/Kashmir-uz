import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:kashmir_decor/catalog/data.dart';
import 'package:kashmir_decor/catalog/domain.dart';

class TestTransport implements HttpClientAdapter {
  bool offline=false;int status=200;int writes=0;int reads=0;
  @override Future<ResponseBody> fetch(RequestOptions options,Stream<Uint8List>? stream,Future<void>? cancel) async {
    if(options.method=='POST'){writes++;}else{reads++;}
    if(offline){throw DioException.connectionError(requestOptions:options,reason:'network offline');}
    final locale=options.queryParameters['locale'];
    final data=options.method=='POST'?{'ok':false}:{'version':1,'locale':locale,'items':[{'id':3,'title':'$locale','image':'/api/media/curtains/3?v=1','images':['/api/media/curtains/3?v=1']}]};
    return ResponseBody.fromString(jsonEncode(data),status,headers:{Headers.contentTypeHeader:[Headers.jsonContentType]});
  }
  @override void close({bool force=false}){}
}
void main(){
  TestWidgetsFlutterBinding.ensureInitialized();
  test('concurrent GETs share a request, locale caches stay isolated and 404 evicts detail',()async{
    SharedPreferences.setMockInitialValues({});final prefs=await SharedPreferences.getInstance();
    final adapter=TestTransport(),dio=Dio(BaseOptions(baseUrl:'https://example.test'));dio.httpClientAdapter=adapter;
    final repo=PublicCatalog(dio,prefs);
    final results=await Future.wait([repo.read('curtains/sample','uz'),repo.read('curtains/sample','uz')]);
    expect(adapter.reads,1);expect(results.first.rows.single.photos.length,1);
    await repo.read('curtains/sample','ru');
    adapter.offline=true;
    expect((await repo.read('curtains/sample','uz')).rows.single.text('title'),'uz');
    expect((await repo.read('curtains/sample','ru')).cached,isTrue);
    adapter.offline=false;adapter.status=404;
    await expectLater(repo.read('curtains/sample','uz'),throwsA(isA<Unavailable>()));
    adapter.offline=true;
    await expectLater(repo.read('curtains/sample','uz'),throwsA(isA<DioException>()));
  });
  test('unconfirmed contact response is a failure and is never retried',()async{
    SharedPreferences.setMockInitialValues({});
    final adapter=TestTransport(),dio=Dio(BaseOptions(baseUrl:'https://example.test'));dio.httpClientAdapter=adapter;
    final repo=PublicCatalog(dio,await SharedPreferences.getInstance());await expectLater(repo.inquire('Test','','Message'),throwsFormatException);expect(adapter.writes,1);
  });
}