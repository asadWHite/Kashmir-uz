class Record {
  const Record(this.fields);
  final Map<String, Object?> fields;
  String text(String key) => fields[key]?.toString().trim() ?? '';
  List<String> get photos => {
    if (text('image').isNotEmpty) text('image'),
    if (fields['images'] case final List images) ...images.whereType<String>().where((s) => s.isNotEmpty),
  }.toList();
  String get id => text('id');
  String get slug => text('slug');
  bool get featured => fields['featured'] == true;
}
class Feed {
  const Feed(this.rows,{this.cached=false});
  final List<Record> rows;
  final bool cached;
}
class Unavailable implements Exception {const Unavailable();}
abstract interface class Catalog {
  Future<Feed> read(String section, String locale);
  Future<void> inquire(String name, String phone, String message);
}
